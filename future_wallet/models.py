from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal, getcontext
from enum import Enum
from typing import Dict, List, Optional, Tuple


# Configure global decimal precision for financial calculations.
getcontext().prec = 28


class AssetCategory(str, Enum):
    LIQUID = "liquid"
    ILLIQUID = "illiquid"
    YIELD_GENERATING = "yield_generating"
    VOLATILE = "volatile"


@dataclass
class CurrencyAmount:
    """Represents an amount in a specific currency."""

    currency: str
    amount: Decimal


@dataclass
class AssetPosition:
    """
    Represents a holding in a specific asset.

    This is intentionally generic; concrete behavior (liquidity, volatility,
    yield, locks) will be modeled by components using these fields.
    """

    id: str
    name: str
    currency: str
    units: Decimal
    unit_price: Decimal  # current price per unit in asset currency
    category: AssetCategory
    locked_until: Optional[date] = None
    allocation_tag: Optional[str] = None  # e.g. "emergency_fund"
    sale_penalty_rate: Decimal = Decimal("0.0")  # fraction lost on forced sale
    cost_basis: Optional[Decimal] = None  # per-unit cost for tax (realized gains)

    @property
    def market_value(self) -> Decimal:
        return self.units * self.unit_price

    def is_liquidatable(self, as_of: date) -> bool:
        """True if asset can be sold (not locked, not allocation-bound)."""
        if self.locked_until and as_of < self.locked_until:
            return False
        return True


@dataclass
class Debt:
    """Represents a liability such as a loan or credit line."""

    id: str
    name: str
    currency: str
    principal: Decimal
    interest_rate_apy: Decimal  # annual percentage yield as fraction, e.g. 0.12 for 12%
    minimum_payment: Decimal
    next_due_date: date
    term_end_date: Optional[date] = None
    is_delinquent: bool = False
    accrued_interest: Decimal = Decimal("0.0")  # interest accrued since last payment


class CashFlowType(str, Enum):
    INCOME = "income"
    EXPENSE = "expense"


@dataclass
class CashFlowStream:
    """
    Simple recurring cash flow definition.

    A positive amount is always specified; the direction (income vs expense)
    is controlled by `flow_type`.
    """

    id: str
    name: str
    flow_type: CashFlowType
    currency: str
    amount: Decimal
    start_date: date
    end_date: Optional[date] = None
    frequency_days: int = 30  # e.g. salary monthly, rent monthly, etc.


@dataclass
class LongTermMetrics:
    """Aggregated behavioral / health metrics."""

    shock_clustering_density: Decimal = Decimal("0.0")
    recovery_slope: Decimal = Decimal("0.0")
    vibe: str = "neutral"
    pet_state: str = "okay"
    shock_resilience_index: Decimal = Decimal("0.0")  # RSI in the spec


@dataclass
class WalletState:
    """
    Core engine state at a single day.

    This is the object that components will read and transform.
    """

    as_of: date
    # Cash balances per currency code, e.g. {"USD": Decimal("1000.00")}
    cash: Dict[str, Decimal] = field(default_factory=dict)
    # Assets and debts
    assets: List[AssetPosition] = field(default_factory=list)
    debts: List[Debt] = field(default_factory=list)

    # Derived metrics
    credit_score: Decimal = Decimal("0.0")
    tax_liability: Decimal = Decimal("0.0")
    net_asset_value: Decimal = Decimal("0.0")
    liquidity_ratio: Decimal = Decimal("0.0")

    # Behavioral metrics
    metrics: LongTermMetrics = field(default_factory=LongTermMetrics)

    # Bookkeeping for risk metrics
    is_bankrupt: bool = False
    first_collapse_day_index: Optional[int] = None

    # Tax and realized gains (for taxation component)
    realized_gains_ytd: Decimal = Decimal("0.0")  # in base currency
    cumulative_deficit: Decimal = Decimal("0.0")  # for recovery slope

    # Rolling history for behavioral metrics (last N days)
    nav_history: List[Decimal] = field(default_factory=list)


@dataclass
class Environment:
    """
    Exogenous information for a single simulation day.

    Includes FX tables, market factors, tax rules, etc. For the base engine
    we keep this minimal and expand as we add concrete components.
    """

    day_index: int
    date: date

    # FX rates represented as mapping (base, quote) -> rate (quote per 1 base).
    fx_rates: Dict[Tuple[str, str], Decimal] = field(default_factory=dict)

    # Placeholder for any global market factors (e.g. equity index level).
    market_factors: Dict[str, Decimal] = field(default_factory=dict)


@dataclass
class SimulationConfig:
    """Top-level configuration for a simulation run."""

    start_date: date
    num_days: int
    base_currency: str = "USD"
    random_seed: int = 42


@dataclass
class ScenarioInputs:
    """
    High-level user-provided inputs for a simulation.

    This is a convenience container; the engine itself still works with
    WalletState and Environment objects directly.
    """

    initial_state: WalletState
    cash_flows: List[CashFlowStream] = field(default_factory=list)


@dataclass
class SimulationOutputPacket:
    """Required output schema per spec Table 1."""

    # Finality: statistical distribution of final state
    final_balance_expected: Decimal
    final_balance_5th: Decimal
    final_balance_95th: Decimal

    # Risk: bankruptcy probability and timing
    collapse_probability: Decimal
    collapse_timing_density: List[Decimal]  # per-day or bucketed density

    # Health: qualitative status
    financial_vibe: str
    pet_state: str

    # Scores: credit and RSI evolution
    credit_score_trajectory: List[Decimal]
    shock_resilience_trajectory: List[Decimal]

    # Assets: NAV and liquidity
    nav_trajectory: List[Decimal]
    liquidity_ratio_trajectory: List[Decimal]


@dataclass
class SimulationSnapshot:
    """Immutable snapshot for branching; includes RNG state for determinism."""

    day_index: int
    state: WalletState
    rng_state: object  # numpy bit_generator.state


