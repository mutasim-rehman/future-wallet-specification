# Future Wallet – Financial Simulation Engine

Future Wallet is a high-fidelity, **deterministic** financial projection and simulation engine.
It runs user-specific financial scenarios on a **daily timeline**, modeling:

- Multi-currency cash flows and exchange rates
- Asset portfolio valuation and liquidity
- Credit-score and taxation subsystems
- Long-term behavioral metrics (shocks, recovery, “vibe”)
- Snapshotting and branching for “what-if” simulations

## Tech Stack (MVP)

- **Language**: Python 3.11+
- **Core**: Custom deterministic simulation engine
- **Libraries**:
  - `decimal` / `pydantic` for precise, validated financial state
  - `networkx` for dependency graph (DAG) resolution
  - `numpy` for numerical routines and RNG

## Quickstart (once code is implemented)

1. Create a virtual environment and install dependencies:

```bash
python -m venv .venv
.venv\Scripts\activate  # On Windows
pip install -r requirements.txt
```

2. Run a simple simulation:

```bash
python -m examples.simple_simulation
```

3. Load datasets from Kaggle (optional; requires [Kaggle API credentials](https://www.kaggle.com/settings)):

```bash
python -m examples.load_kaggle_dataset
```

## Datasets (kagglehub)

Datasets are fetched programmatically via `kagglehub`—no manual download. Place `kaggle.json` in `~/.kaggle/` (or `%USERPROFILE%\.kaggle\` on Windows). The jacksoncrow/stock-market-dataset is used as the default; adapt `future_wallet/data_loaders.py` for other datasets.

## Project Structure

- `future_wallet/`
  - Core engine, models, and components
- `examples/`
  - Example scripts demonstrating how to run simulations

This repository is currently in the **scaffolding** phase; the next steps are to
implement the core state models and the simulation engine loop.

