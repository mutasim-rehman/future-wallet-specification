from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import List, Tuple

from .components import Component
from .models import (
    AssetPosition,
    CashFlowStream,
    CashFlowType,
    Environment,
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

    flows: List[CashFlowStream]

    def __init__(self, name: str, flows: List[CashFlowStream], start_index: int = 0):
        super().__init__(name=name, depends_on=set())
        self.flows = flows
        self._start_index = start_index

    def update(self, state: WalletState, env: Environment) -> WalletState:
        if state.is_bankrupt:
            return state

        for flow in self.flows:
            if _is_active(flow, env.date, env.day_index, self._start_index):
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

    base_currency: str

    def __init__(self, base_currency: str, name: str = "fx_nav_liquidity"):
        super().__init__(name=name, depends_on=set())
        self.base_currency = base_currency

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

