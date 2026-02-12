from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, timedelta
from decimal import Decimal
from typing import List, Tuple

from .components import Component
from .models import (
    AssetCategory,
    AssetPosition,
    CashFlowStream,
    CashFlowType,
    Debt,
    Environment,
    LongTermMetrics,
    WalletState,
)


def _is_active(flow: CashFlowStream, current_date: date, day_index: int, start_index: int) -> bool:
    if current_date < flow.start_date:
        return False
    if flow.end_date is not None and current_date > flow.end_date:
        return False
    # Simple recurring schedule: every `frequency_days` from first active day.
    offset = day_index - start_index
    return offset >= 0 and (offset % flow.frequency_days == 0)


@dataclass
class CashFlowComponent(Component):
    """
    Applies recurring income and expense streams to wallet cash balances.
    """

    flows: List[CashFlowStream] = field(default_factory=list)
    start_index: int = 0

    def update(self, state: WalletState, env: Environment) -> WalletState:
        if state.is_bankrupt:
            return state

        for flow in self.flows:
            if _is_active(flow, env.date, env.day_index, self.start_index):
                sign = Decimal("1") if flow.flow_type == CashFlowType.INCOME else Decimal("-1")
                delta = sign * flow.amount
                prev = state.cash.get(flow.currency, Decimal("0"))
                state.cash[flow.currency] = prev + delta

        return state


@dataclass
class AssetValuationComponent(Component):
    """
    Updates asset unit prices based on a daily return factor from the environment.

    For now this is a simple deterministic rule driven by
    `env.market_factors["equity_return"]` if present, otherwise no change.
    """

    def __init__(self, name: str = "asset_valuation"):
        super().__init__(name=name, depends_on=set())

    def update(self, state: WalletState, env: Environment) -> WalletState:
        if state.is_bankrupt:
            return state

        daily_ret = env.market_factors.get("equity_return", Decimal("0"))
        one = Decimal("1")

        if daily_ret == 0 or not state.assets:
            return state

        for asset in state.assets:
            asset.unit_price = asset.unit_price * (one + daily_ret)

        return state


@dataclass
class FxNavAndLiquidityComponent(Component):
    """
    Computes NAV and liquidity ratio in a chosen base currency using FX tables.

    Assumptions (for now):
    - All assets are fully liquid for liquidity_ratio calculation.
    - NAV is sum of:
        - all cash (converted to base currency)
        - all asset market values (converted to base currency)
    - Liquidity ratio = liquid_cash_in_base / NAV (0 if NAV <= 0).
    """

    base_currency: str = "USD"

    def __post_init__(self) -> None:
        if "asset_valuation" not in self.depends_on:
            object.__setattr__(self, "depends_on", self.depends_on | {"asset_valuation"})

    def _convert(
        self, amount: Decimal, from_ccy: str, fx_table: dict[Tuple[str, str], Decimal]
    ) -> Decimal:
        if from_ccy == self.base_currency:
            return amount
        pair = (from_ccy, self.base_currency)
        rate = fx_table.get(pair)
        if rate is None:
            # No direct pair; assume 1:1 as a safe fallback for now.
            return amount
        return amount * rate

    def update(self, state: WalletState, env: Environment) -> WalletState:
        total_nav_base = Decimal("0")
        liquid_cash_base = Decimal("0")

        # Cash
        for ccy, bal in state.cash.items():
            converted = self._convert(bal, ccy, env.fx_rates)
            total_nav_base += converted
            liquid_cash_base += converted

        # Assets
        for asset in state.assets:
            mv = asset.market_value
            converted = self._convert(mv, asset.currency, env.fx_rates)
            total_nav_base += converted

        state.net_asset_value = total_nav_base
        if total_nav_base > 0:
            state.liquidity_ratio = liquid_cash_base / total_nav_base
        else:
            state.liquidity_ratio = Decimal("0")

        return state


# --- Liquidity order for forced sales: liquid first, then volatile, yield, illiquid ---
_LIQUIDITY_ORDER = {
    AssetCategory.LIQUID: 0,
    AssetCategory.VOLATILE: 1,
    AssetCategory.YIELD_GENERATING: 2,
    AssetCategory.ILLIQUID: 3,
}


@dataclass
class DebtPaymentComponent(Component):
    """
    Accrues daily interest on debts and applies minimum payments on due dates.
    Marks debts delinquent if cash insufficient.
    """

    base_currency: str = "USD"

    def __post_init__(self) -> None:
        if "cash_flows" not in self.depends_on:
            object.__setattr__(self, "depends_on", self.depends_on | {"cash_flows"})

    def _convert(
        self, amount: Decimal, from_ccy: str, fx_table: dict[Tuple[str, str], Decimal]
    ) -> Decimal:
        if from_ccy == self.base_currency:
            return amount
        pair = (from_ccy, self.base_currency)
        rate = fx_table.get(pair)
        if rate is None:
            return amount
        return amount * rate

    def update(self, state: WalletState, env: Environment) -> WalletState:
        if state.is_bankrupt:
            return state

        for debt in state.debts:
            if debt.principal <= 0:
                continue
            # Daily interest accrual
            daily_rate = debt.interest_rate_apy / Decimal("365")
            debt.accrued_interest += debt.principal * daily_rate

            # Payment due today
            if env.date >= debt.next_due_date:
                total_due = debt.principal + debt.accrued_interest
                payment = min(debt.minimum_payment, total_due)
                cash = state.cash.get(debt.currency, Decimal("0"))

                if cash >= payment:
                    state.cash[debt.currency] = cash - payment
                    # Apply payment: interest first, then principal
                    payment_to_interest = min(payment, debt.accrued_interest)
                    payment_to_principal = payment - payment_to_interest
                    debt.accrued_interest -= payment_to_interest
                    debt.principal -= payment_to_principal
                    debt.next_due_date = env.date + timedelta(days=30)
                    debt.is_delinquent = False
                else:
                    debt.is_delinquent = True

        return state


@dataclass
class LiquidationComponent(Component):
    """
    Auto-sells assets when total cash (in base currency) is negative.
    Respects locks; sells by liquidity order (liquid first); applies sale penalties.
    Tracks realized gains for taxation.
    """

    base_currency: str = "USD"

    def __post_init__(self) -> None:
        base = {"debt_payment", "asset_valuation"}
        if base != self.depends_on:
            object.__setattr__(self, "depends_on", base)

    def _convert(
        self, amount: Decimal, from_ccy: str, fx_table: dict[Tuple[str, str], Decimal]
    ) -> Decimal:
        if from_ccy == self.base_currency:
            return amount
        pair = (from_ccy, self.base_currency)
        rate = fx_table.get(pair)
        if rate is None:
            return amount
        return amount * rate

    def _total_cash_base(self, state: WalletState, env: Environment) -> Decimal:
        total = Decimal("0")
        for ccy, bal in state.cash.items():
            total += self._convert(bal, ccy, env.fx_rates)
        return total

    def update(self, state: WalletState, env: Environment) -> WalletState:
        if state.is_bankrupt:
            return state

        total_cash = self._total_cash_base(state, env)
        if total_cash >= 0:
            return state

        deficit = -total_cash
        sorted_assets = sorted(
            [a for a in state.assets if a.is_liquidatable(env.date) and a.units > 0],
            key=lambda a: _LIQUIDITY_ORDER.get(a.category, 99),
        )

        for asset in sorted_assets:
            if deficit <= 0:
                break
            mv = asset.market_value
            proceeds_before_penalty = self._convert(mv, asset.currency, env.fx_rates)
            penalty = proceeds_before_penalty * asset.sale_penalty_rate
            proceeds = proceeds_before_penalty - penalty

            cost_basis = asset.cost_basis or asset.unit_price
            realized_per_unit = asset.unit_price - cost_basis
            realized_gain = realized_per_unit * asset.units
            realized_gain_base = self._convert(realized_gain, asset.currency, env.fx_rates)
            state.realized_gains_ytd += max(realized_gain_base, Decimal("0"))

            state.cash[asset.currency] = state.cash.get(asset.currency, Decimal("0")) + mv * (Decimal("1") - asset.sale_penalty_rate)
            deficit -= proceeds
            asset.units = Decimal("0")

        state.assets = [a for a in state.assets if a.units > 0]
        total_cash_after = self._total_cash_base(state, env)
        if total_cash_after < 0:
            state.is_bankrupt = True
            if state.first_collapse_day_index is None:
                state.first_collapse_day_index = env.day_index

        return state


@dataclass
class CreditScoreComponent(Component):
    """
    Updates credit score based on debt ratio and payment punctuality.
    Simple model: score moves toward a target derived from debt/NAV and delinquency.
    """

    base_currency: str = "USD"
    max_score: Decimal = Decimal("850")
    min_score: Decimal = Decimal("300")

    def __post_init__(self) -> None:
        if "debt_payment" not in self.depends_on:
            object.__setattr__(self, "depends_on", self.depends_on | {"debt_payment"})

    def update(self, state: WalletState, env: Environment) -> WalletState:
        if state.is_bankrupt:
            state.credit_score = self.min_score
            return state

        total_debt = sum(d.principal + d.accrued_interest for d in state.debts)
        nav = state.net_asset_value

        if nav <= 0:
            debt_ratio = Decimal("1.0")
        else:
            debt_ratio = total_debt / nav

        delinquent_count = sum(1 for d in state.debts if d.is_delinquent)
        punctuality = Decimal("1") - (Decimal("0.1") * delinquent_count)

        target = self.max_score - (debt_ratio * Decimal("400")) + (punctuality * Decimal("50"))
        target = max(self.min_score, min(self.max_score, target))
        decay = Decimal("0.95")
        state.credit_score = decay * state.credit_score + (Decimal("1") - decay) * target
        return state


@dataclass
class TaxationComponent(Component):
    """
    Applies tax on realized gains (e.g. from asset sales).
    Simple progressive brackets: 0%, 10%, 20% on gains.
    """

    def __init__(self, name: str = "taxation"):
        super().__init__(name=name, depends_on={"liquidation"})

    def update(self, state: WalletState, env: Environment) -> WalletState:
        if state.is_bankrupt:
            return state

        gains = state.realized_gains_ytd
        if gains <= 0:
            return state

        # Simple progressive: 0-10k @ 0%, 10k-50k @ 10%, 50k+ @ 20%
        tax = Decimal("0")
        if gains > 50000:
            tax += (gains - 50000) * Decimal("0.20")
            gains = Decimal("50000")
        if gains > 10000:
            tax += (gains - 10000) * Decimal("0.10")
        state.tax_liability = tax
        return state


@dataclass
class BehavioralMetricsComponent(Component):
    """
    Maintains rolling metrics: shock clustering, recovery slope, vibe, pet state
    """

    def __init__(self, name: str = "behavioral_metrics"):
        super().__init__(name=name, depends_on={"fx_nav_liquidity"})

    def update(self, state: WalletState, env: Environment) -> WalletState:
        nav = state.net_asset_value
        state.nav_history = (state.nav_history + [nav])[-30:]

        if len(state.nav_history) < 2:
            return state

        prev_nav = state.nav_history[-2]
        if prev_nav > 0 and nav < prev_nav:
            delta = prev_nav - nav
            state.metrics.shock_clustering_density += delta / prev_nav
            state.cumulative_deficit = max(state.cumulative_deficit, delta)
        elif state.cumulative_deficit > 0 and nav > prev_nav:
            state.metrics.recovery_slope = (nav - prev_nav) / nav if nav > 0 else Decimal("0")

        state.metrics.shock_resilience_index = Decimal("1") - min(
            state.metrics.shock_clustering_density / Decimal("10"),
            Decimal("1"),
        )

        if state.metrics.shock_clustering_density > Decimal("2"):
            state.metrics.vibe = "stressed"
            state.metrics.pet_state = "sick"
        elif state.metrics.shock_clustering_density > Decimal("0.5"):
            state.metrics.vibe = "cautious"
            state.metrics.pet_state = "tired"
        else:
            state.metrics.vibe = "calm"
            state.metrics.pet_state = "healthy"

        return state

