"""Optional data processing entrypoint.

The repository already includes `data/processed/karnataka_full_dataset.csv` for
the sandbox. This script exists only to document the relative paths expected by
the forecasting layer; production ingestion should replace it with read-only
connectors to the approved weather and generation sources.
"""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = ROOT / "data" / "raw"
PROCESSED_PATH = ROOT / "data" / "processed" / "karnataka_full_dataset.csv"


def main() -> None:
    if not RAW_DIR.exists():
        raise SystemExit(f"Raw data directory not found: {RAW_DIR}")
    if not PROCESSED_PATH.exists():
        raise SystemExit(
            "Processed sandbox dataset is missing. Add a masked or synthetic CSV "
            f"at {PROCESSED_PATH} with the columns used by src/forecasting_engine.py."
        )
    print(f"Using processed sandbox dataset: {PROCESSED_PATH}")


if __name__ == "__main__":
    main()
