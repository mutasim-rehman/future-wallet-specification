"""
Minimal example of running the Future Wallet simulation engine.

This uses a very simple component that:
- accrues a fixed daily interest on total net cash
- recomputes NAV and a toy liquidity ratio

This is purely to validate that the engine wiring works; it will be
replaced/extended with the full financial model later.
"""

from datetime import date, timedelta
from decimal import Decimal

from future_wallet.engine import SimulationEngine
from future_wallet.models import (
    AssetCategory,
    AssetPosition,
    CashFlowStream,
    CashFlowType,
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


def build_environments(cfg: SimulationConfig) -> list[Environment]:
    envs = []
    for i in range(cfg.num_days):
        d = cfg.start_date + timedelta(days=i)
        # Simple, deterministic environment:
        # - flat FX: 1 USD = 0.9 EUR, 1 EUR = 1.111... USD
        # - constant small positive equity return
        fx = {
            ("USD", "EUR"): Decimal("0.9"),
            ("EUR", "USD"): Decimal("1.1111111111"),
        }
        market = {
            "equity_return": Decimal("0.001"),  # +0.1% per day
        }
        envs.append(Environment(day_index=i, date=d, fx_rates=fx, market_factors=market))
    return envs


def main() -> None:
    cfg = SimulationConfig(
        start_date=date(2026, 1, 1),
        num_days=30,
        base_currency="USD",
        random_seed=123,
    )

    initial_state = WalletState(
        as_of=cfg.start_date,
        cash={"USD": Decimal("1000.00"), "EUR": Decimal("500.00")},
        assets=[
            AssetPosition(
                id="etf-1",
                name="Global Equity ETF",
                currency="USD",
                units=Decimal("10"),
                unit_price=Decimal("100.00"),
                category=AssetCategory.VOLATILE,
                cost_basis=Decimal("100.00"),
            )
        ],
        credit_score=Decimal("700"),
    )

    # Monthly salary (income) and rent (expense) in different currencies.
    flows = [
        CashFlowStream(
            id="salary",
            name="Monthly Salary",
            flow_type=CashFlowType.INCOME,
            currency="USD",
            amount=Decimal("3000.00"),
            start_date=cfg.start_date,
            frequency_days=30,
        ),
        CashFlowStream(
            id="rent",
            name="Monthly Rent",
            flow_type=CashFlowType.EXPENSE,
            currency="EUR",
            amount=Decimal("1200.00"),
            start_date=cfg.start_date,
            frequency_days=30,
        ),
    ]

    engine = SimulationEngine(config=cfg)
    engine.add_component(CashFlowComponent(name="cash_flows", flows=flows))
    engine.add_component(DebtPaymentComponent(name="debt_payment", base_currency=cfg.base_currency))
    engine.add_component(LiquidationComponent(name="liquidation", base_currency=cfg.base_currency))
    engine.add_component(AssetValuationComponent(name="asset_valuation"))
    engine.add_component(FxNavAndLiquidityComponent(name="fx_nav_liquidity", base_currency=cfg.base_currency))
    engine.add_component(TaxationComponent(name="taxation"))
    engine.add_component(CreditScoreComponent(name="credit_score", base_currency=cfg.base_currency))
    engine.add_component(BehavioralMetricsComponent(name="behavioral_metrics"))

    environments = build_environments(cfg)
    result = engine.run(initial_state, environments)
    packet = build_output_packet(result)

    final_state = result.states[-1]
    print(f"Final NAV in {cfg.base_currency} after {cfg.num_days} days: {final_state.net_asset_value}")
    print(f"Final liquidity ratio: {final_state.liquidity_ratio}")
    print(f"Financial vibe: {packet.financial_vibe}, Pet state: {packet.pet_state}")
    print(f"Credit score: {final_state.credit_score}")
    print(f"Final cash balances: {final_state.cash}")


if __name__ == "__main__":
    main()

