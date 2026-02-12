"""Output packet builder per spec Table 1."""

from __future__ import annotations

from decimal import Decimal

from .engine import SimulationResult
from .models import SimulationConfig, SimulationOutputPacket, WalletState


def build_output_packet(result: SimulationResult) -> SimulationOutputPacket:
    """
    Build the required output packet from a simulation result.

    For a single deterministic run:
    - Finality: final NAV is the single value (5th/95th = same)
    - Risk: collapse_prob = 1 if bankrupt else 0; timing from first_collapse_day_index
    - Health/Scores/Assets: from final state trajectories
    """
    states = result.states
    if not states:
        return SimulationOutputPacket(
            final_balance_expected=Decimal("0"),
            final_balance_5th=Decimal("0"),
            final_balance_95th=Decimal("0"),
            collapse_probability=Decimal("0"),
            collapse_timing_density=[],
            financial_vibe="unknown",
            pet_state="unknown",
            credit_score_trajectory=[],
            shock_resilience_trajectory=[],
            nav_trajectory=[],
            liquidity_ratio_trajectory=[],
        )

    final = states[-1]
    nav_traj = [s.net_asset_value for s in states]
    liq_traj = [s.liquidity_ratio for s in states]
    credit_traj = [s.credit_score for s in states]
    rsi_traj = [s.metrics.shock_resilience_index for s in states]

    collapse_prob = Decimal("1") if final.is_bankrupt else Decimal("0")
    collapse_density = []
    if final.first_collapse_day_index is not None:
        collapse_density = [Decimal("0")] * len(states)
        collapse_density[final.first_collapse_day_index] = Decimal("1")

    return SimulationOutputPacket(
        final_balance_expected=final.net_asset_value,
        final_balance_5th=final.net_asset_value,
        final_balance_95th=final.net_asset_value,
        collapse_probability=collapse_prob,
        collapse_timing_density=collapse_density,
        financial_vibe=final.metrics.vibe,
        pet_state=final.metrics.pet_state,
        credit_score_trajectory=credit_traj,
        shock_resilience_trajectory=rsi_traj,
        nav_trajectory=nav_traj,
        liquidity_ratio_trajectory=liq_traj,
    )
