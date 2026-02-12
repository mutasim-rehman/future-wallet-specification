"""
Demo: Run simulation and generate visual charts (matplotlib).

This script runs the Future Wallet engine with a sample scenario and produces
multiple charts: NAV trajectory, credit score, liquidity, cash flow breakdown,
and daily change.

Usage:
  pip install matplotlib
  python -m examples.demo_with_charts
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
        fx = {
            ("USD", "EUR"): Decimal("0.9"),
            ("EUR", "USD"): Decimal("1.1111111111"),
        }
        market = {"equity_return": Decimal("0.001")}
        envs.append(Environment(day_index=i, date=d, fx_rates=fx, market_factors=market))
    return envs


def main() -> None:
    cfg = SimulationConfig(
        start_date=date(2026, 1, 1),
        num_days=90,
        base_currency="USD",
        random_seed=42,
    )

    initial_state = WalletState(
        as_of=cfg.start_date,
        cash={"USD": Decimal("8000.00"), "EUR": Decimal("500.00")},
        assets=[
            AssetPosition(
                id="etf-1",
                name="Global Equity ETF",
                currency="USD",
                units=Decimal("15"),
                unit_price=Decimal("100.00"),
                category=AssetCategory.VOLATILE,
                cost_basis=Decimal("100.00"),
            )
        ],
        credit_score=Decimal("720"),
    )

    flows = [
        CashFlowStream(
            id="salary",
            name="Monthly Salary",
            flow_type=CashFlowType.INCOME,
            currency="USD",
            amount=Decimal("4500.00"),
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

    nav_traj = [float(s.net_asset_value) for s in result.states]
    credit_traj = [float(s.credit_score) for s in result.states]
    liq_traj = [float(s.liquidity_ratio) * 100 for s in result.states]
    rsi_traj = [float(s.metrics.shock_resilience_index) * 100 for s in result.states]

    try:
        import matplotlib.pyplot as plt
        import matplotlib.dates as mdates
    except ImportError:
        print("Install matplotlib to generate charts: pip install matplotlib")
        print("\nTrajectory summary (first/last 5 days):")
        for i in [0, 1, 2, 3, 4, cfg.num_days - 5, cfg.num_days - 4, cfg.num_days - 3, cfg.num_days - 2, cfg.num_days - 1]:
            if i < len(nav_traj):
                d = cfg.start_date + timedelta(days=i)
                print(f"  Day {i:3d} ({d}): NAV=${nav_traj[i]:,.0f}  Credit={credit_traj[i]:.0f}  Liq={liq_traj[i]:.1f}%")
        return

    days = list(range(cfg.num_days))
    dates = [cfg.start_date + timedelta(days=i) for i in days]

    fig, axes = plt.subplots(2, 3, figsize=(14, 8))
    fig.suptitle("Future Wallet – Simulation Demo Charts", fontsize=14, fontweight="bold")

    # 1. NAV trajectory
    ax1 = axes[0, 0]
    ax1.plot(days, nav_traj, color="#6366f1", linewidth=2)
    ax1.fill_between(days, nav_traj, alpha=0.2, color="#6366f1")
    ax1.set_title("Net Asset Value")
    ax1.set_ylabel("USD")
    ax1.grid(True, alpha=0.3)
    ax1.ticklabel_format(style="plain", axis="y")

    # 2. Credit score
    ax2 = axes[0, 1]
    ax2.plot(days, credit_traj, color="#22c55e", linewidth=2)
    ax2.set_title("Credit Score")
    ax2.set_ylabel("Score")
    ax2.set_ylim(300, 850)
    ax2.grid(True, alpha=0.3)

    # 3. Liquidity ratio
    ax3 = axes[0, 2]
    ax3.plot(days, liq_traj, color="#06b6d4", linewidth=2)
    ax3.fill_between(days, liq_traj, alpha=0.2, color="#06b6d4")
    ax3.set_title("Liquidity Ratio")
    ax3.set_ylabel("%")
    ax3.set_ylim(0, 100)
    ax3.grid(True, alpha=0.3)

    # 4. Shock resilience (RSI)
    ax4 = axes[1, 0]
    ax4.plot(days, rsi_traj, color="#f59e0b", linewidth=2)
    ax4.set_title("Shock Resilience (RSI)")
    ax4.set_ylabel("%")
    ax4.set_ylim(0, 100)
    ax4.grid(True, alpha=0.3)

    # 5. Daily NAV change
    daily_change = [nav_traj[i] - nav_traj[i - 1] for i in range(1, len(nav_traj))]
    colors = ["#22c55e" if c >= 0 else "#ef4444" for c in daily_change]
    ax5 = axes[1, 1]
    ax5.bar(days[1:], daily_change, color=colors, alpha=0.8)
    ax5.set_title("Daily NAV Change")
    ax5.set_ylabel("USD")
    ax5.axhline(0, color="gray", linestyle="--", linewidth=0.5)
    ax5.grid(True, alpha=0.3, axis="y")

    # 6. Cash by currency (pie)
    final_cash = result.states[-1].cash
    cash_items = [(k, float(v)) for k, v in final_cash.items() if float(v) > 0]
    ax6 = axes[1, 2]
    ax6.set_title("Final Cash by Currency")
    if cash_items:
        cash_labels = [k for k, _ in cash_items]
        cash_values = [v for _, v in cash_items]
        colors_pie = ["#6366f1", "#06b6d4", "#22c55e", "#f59e0b"]
        ax6.pie(cash_values, labels=cash_labels, autopct="%1.1f%%", colors=colors_pie[: len(cash_labels)], startangle=90)
    else:
        ax6.text(0.5, 0.5, "No cash", ha="center", va="center", transform=ax6.transAxes)
    ax6.set_title("Final Cash by Currency")

    plt.tight_layout()
    out_path = "demo_charts.png"
    plt.savefig(out_path, dpi=120, bbox_inches="tight", facecolor="white")
    print(f"Charts saved to {out_path}")
    plt.close()


if __name__ == "__main__":
    main()
