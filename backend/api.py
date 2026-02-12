from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal
from typing import List

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from future_wallet.engine import SimulationEngine
from future_wallet.models import (
    AssetCategory,
    AssetPosition,
    CashFlowStream,
    CashFlowType,
    Debt,
    Environment,
    SimulationConfig,
    WalletState,
)
from future_wallet.output import build_output_packet
from future_wallet.standard_components import (
    AssetValuationComponent,
    BehavioralMetricsComponent,
    CashFlowComponent,
    CreditScoreComponent,
    DebtPaymentComponent,
    FxNavAndLiquidityComponent,
    LiquidationComponent,
    TaxationComponent,
)

app = FastAPI(title="Future Wallet Simulation API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AssetInput(BaseModel):
    id: str
    name: str
    currency: str
    units: Decimal
    unit_price: Decimal
    category: AssetCategory = AssetCategory.VOLATILE


class DebtInput(BaseModel):
    id: str
    name: str
    currency: str
    principal: Decimal
    interest_rate_apy: Decimal
    minimum_payment: Decimal
    next_due_date: date


class CashFlowInput(BaseModel):
    id: str
    name: str
    flow_type: str  # "income" | "expense"
    currency: str
    amount: Decimal
    start_date: date
    frequency_days: int = 30


class SimulationRequest(BaseModel):
    start_date: date
    num_days: int = Field(gt=0, le=365)
    base_currency: str = "USD"
    initial_cash: dict[str, Decimal] = Field(default_factory=lambda: {"USD": Decimal("1000.00")})
    assets: List[AssetInput] = Field(default_factory=list)
    debts: List[DebtInput] = Field(default_factory=list)
    cash_flows: List[CashFlowInput] = Field(default_factory=list)


class SimulationResponse(BaseModel):
    final_balance_expected: Decimal
    final_balance_5th: Decimal
    final_balance_95th: Decimal
    collapse_probability: Decimal
    financial_vibe: str
    pet_state: str
    final_credit_score: Decimal
    final_nav: Decimal
    final_liquidity_ratio: Decimal
    final_cash: dict[str, Decimal]
    is_bankrupt: bool
    nav_trajectory: List[float] = []
    liquidity_ratio_trajectory: List[float] = []
    credit_score_trajectory: List[float] = []
    shock_resilience_trajectory: List[float] = []
    collapse_timing_density: List[float] = []
    income_total: float | None = None
    expense_total: float | None = None


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


def _build_environments(cfg: SimulationConfig) -> list[Environment]:
    envs: list[Environment] = []
    for i in range(cfg.num_days):
        d = cfg.start_date + timedelta(days=i)
        fx = {
            ("USD", "EUR"): Decimal("0.9"),
            ("EUR", "USD"): Decimal("1.1111111111"),
        }
        market = {
            "equity_return": Decimal("0.001"),
        }
        envs.append(Environment(day_index=i, date=d, fx_rates=fx, market_factors=market))
    return envs


@app.post("/simulate", response_model=SimulationResponse)
def simulate(req: SimulationRequest) -> SimulationResponse:
    cfg = SimulationConfig(
        start_date=req.start_date,
        num_days=req.num_days,
        base_currency=req.base_currency,
        random_seed=123,
    )

    assets = [
        AssetPosition(
            id=a.id,
            name=a.name,
            currency=a.currency,
            units=a.units,
            unit_price=a.unit_price,
            category=a.category,
            cost_basis=a.unit_price,
        )
        for a in req.assets
    ]

    debts = [
        Debt(
            id=d.id,
            name=d.name,
            currency=d.currency,
            principal=d.principal,
            interest_rate_apy=d.interest_rate_apy,
            minimum_payment=d.minimum_payment,
            next_due_date=d.next_due_date,
        )
        for d in req.debts
    ]

    flows = [
        CashFlowStream(
            id=f.id,
            name=f.name,
            flow_type=CashFlowType.INCOME if f.flow_type == "income" else CashFlowType.EXPENSE,
            currency=f.currency,
            amount=f.amount,
            start_date=f.start_date,
            frequency_days=f.frequency_days,
        )
        for f in req.cash_flows
    ]

    initial_state = WalletState(
        as_of=cfg.start_date,
        cash={k: v for k, v in req.initial_cash.items()},
        assets=assets,
        debts=debts,
        credit_score=Decimal("700"),
    )

    engine = SimulationEngine(config=cfg)
    engine.add_component(CashFlowComponent(name="cash_flows", flows=flows))
    engine.add_component(DebtPaymentComponent(name="debt_payment", base_currency=cfg.base_currency))
    engine.add_component(LiquidationComponent(name="liquidation", base_currency=cfg.base_currency))
    engine.add_component(AssetValuationComponent(name="asset_valuation"))
    engine.add_component(FxNavAndLiquidityComponent(name="fx_nav_liquidity", base_currency=cfg.base_currency))
    engine.add_component(TaxationComponent(name="taxation"))
    engine.add_component(CreditScoreComponent(name="credit_score", base_currency=cfg.base_currency))
    engine.add_component(BehavioralMetricsComponent(name="behavioral_metrics"))

    envs = _build_environments(cfg)
    result = engine.run(initial_state, envs)
    packet = build_output_packet(result)
    final_state = result.states[-1]

    num_months = (cfg.num_days + 29) // 30
    income_total = sum(
        float(f.amount) * num_months for f in req.cash_flows if f.flow_type == "income"
    ) or None
    expense_total = sum(
        float(f.amount) * num_months for f in req.cash_flows if f.flow_type == "expense"
    ) or None

    nav_traj = [float(v) for v in packet.nav_trajectory]
    liq_traj = [float(v) for v in packet.liquidity_ratio_trajectory]
    credit_traj = [float(v) for v in packet.credit_score_trajectory]
    rsi_traj = [float(v) for v in packet.shock_resilience_trajectory]
    collapse_density = [float(v) for v in packet.collapse_timing_density]

    return SimulationResponse(
        final_balance_expected=packet.final_balance_expected,
        final_balance_5th=packet.final_balance_5th,
        final_balance_95th=packet.final_balance_95th,
        collapse_probability=packet.collapse_probability,
        financial_vibe=packet.financial_vibe,
        pet_state=packet.pet_state,
        final_credit_score=final_state.credit_score,
        final_nav=final_state.net_asset_value,
        final_liquidity_ratio=final_state.liquidity_ratio,
        final_cash=final_state.cash,
        is_bankrupt=final_state.is_bankrupt,
        nav_trajectory=nav_traj,
        liquidity_ratio_trajectory=liq_traj,
        credit_score_trajectory=credit_traj,
        shock_resilience_trajectory=rsi_traj,
        collapse_timing_density=collapse_density,
        income_total=income_total,
        expense_total=expense_total,
    )
