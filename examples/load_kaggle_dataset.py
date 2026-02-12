"""
Example: Load the stock-market-dataset from Kaggle using kagglehub.

Requires Kaggle API credentials in ~/.kaggle/kaggle.json
(create at https://www.kaggle.com/settings -> API -> Create New Token).
"""

from future_wallet.data_loaders import load_stock_market_dataset


def main() -> None:
    print("Downloading jacksoncrow/stock-market-dataset via kagglehub (cached after first run)...")
    frames = load_stock_market_dataset()
    print(f"Loaded {len(frames)} file(s):")
    for name, df in frames.items():
        print(f"  {name}: {df.shape[0]} rows, columns: {list(df.columns)}")
        if not df.empty:
            print(f"    Head:\n{df.head()}")


if __name__ == "__main__":
    main()
