"""
Data loaders for Future Wallet, using kagglehub for programmatic dataset access.

Requires Kaggle API credentials in ~/.kaggle/kaggle.json (or %USERPROFILE%\.kaggle\ on Windows).
"""

from __future__ import annotations

from pathlib import Path
import pandas as pd


def load_kaggle_dataset(
    dataset_owner: str,
    dataset_name: str,
    *,
    subdir: str | None = None,
) -> Path:
    """
    Download a Kaggle dataset via kagglehub and return its path.

    The dataset is cached locally. First run downloads; subsequent runs use cache.

    Args:
        dataset_owner: Dataset owner (e.g. "jacksoncrow")
        dataset_name: Dataset slug (e.g. "stock-market-dataset")
        subdir: Optional subdirectory within the dataset folder.

    Returns:
        Path to the dataset root (or subdir if specified).

    Raises:
        ImportError: If kagglehub is not installed.
        RuntimeError: If Kaggle credentials are missing or invalid.
    """
    try:
        import kagglehub
    except ImportError:
        raise ImportError(
            "kagglehub is required. Install with: pip install kagglehub"
        ) from None

    path = kagglehub.dataset_download(f"{dataset_owner}/{dataset_name}")
    base = Path(path)
    if subdir:
        return base / subdir
    return base


def load_csvs_from_path(
    path: Path,
    *,
    pattern: str = "*.csv",
) -> dict[str, pd.DataFrame]:
    """
    Load all CSV files from a directory into a dict of DataFrames.

    Args:
        path: Directory path (from load_kaggle_dataset or similar).
        pattern: Glob pattern for CSV files.

    Returns:
        Dict mapping filename (without extension) -> DataFrame.
    """
    if not path.is_dir():
        path = path.parent

    frames: dict[str, pd.DataFrame] = {}
    for f in path.glob(pattern):
        if f.is_file():
            frames[f.stem] = pd.read_csv(f)
    return frames


def load_stock_market_dataset() -> dict[str, pd.DataFrame]:
    """
    Load the jacksoncrow/stock-market-dataset via kagglehub.

    Returns:
        Dict of DataFrames keyed by filename (without .csv).
        Typical structure: multiple CSVs with stock data (Date, Open, High, Low, Close, Volume, etc.).
    """
    path = load_kaggle_dataset("jacksoncrow", "stock-market-dataset")
    return load_csvs_from_path(path)


def build_daily_returns_from_dataframe(
    df: pd.DataFrame,
    *,
    date_col: str = "Date",
    close_col: str = "Close",
    symbol_col: str | None = None,
) -> pd.DataFrame:
    """
    Compute daily returns from a price DataFrame.

    Args:
        df: DataFrame with date and price columns.
        date_col: Name of the date column.
        close_col: Name of the close/price column.
        symbol_col: Optional column to group by (e.g. ticker symbol).

    Returns:
        DataFrame with date index and daily return(s).
    """
    out = df.copy()
    out[date_col] = pd.to_datetime(out[date_col])
    out = out.sort_values(date_col)

    if symbol_col and symbol_col in out.columns:
        out["daily_return"] = out.groupby(symbol_col)[close_col].pct_change()
    else:
        out["daily_return"] = out[close_col].pct_change()

    return out
