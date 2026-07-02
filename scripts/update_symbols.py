from __future__ import annotations

import json
from pathlib import Path

import FinanceDataReader as fdr


ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
OUTPUT_FILE = DATA_DIR / "stocks.json"

KR_MARKETS = {"KOSPI", "KOSDAQ", "KONEX"}
US_MARKETS = {"NASDAQ", "NYSE", "AMEX"}
ETF_MARKETS = {"ETF/KR", "ETF/US"}


def normalize_records(frame, market_key: str) -> list[dict[str, str]]:
    records: list[dict[str, str]] = []

    for row in frame.fillna("").to_dict("records"):
        symbol = str(row.get("Symbol") or row.get("Code") or "").strip().upper()
        name = str(row.get("Name", "")).strip()
        market = str(row.get("Market", "") or market_key).strip().upper()

        if not symbol or not name:
            continue

        if market_key == "KRX" and market not in KR_MARKETS:
            continue

        if market_key == "US" and market not in US_MARKETS:
            continue

        if market_key in ETF_MARKETS:
            market = market_key

        records.append(
            {
                "symbol": symbol,
                "name": name,
                "market": market,
            }
        )

    return records


def load_kr_symbols() -> list[dict[str, str]]:
    frame = fdr.StockListing("KRX")
    return normalize_records(frame, "KRX")


def load_kr_etfs() -> list[dict[str, str]]:
    frame = fdr.StockListing("ETF/KR")
    return normalize_records(frame, "ETF/KR")


def load_us_symbols() -> list[dict[str, str]]:
    listings = []
    for market in ("NASDAQ", "NYSE", "AMEX"):
        frame = fdr.StockListing(market)
        listings.extend(normalize_records(frame, market))
    return listings


def load_us_etfs() -> list[dict[str, str]]:
    frame = fdr.StockListing("ETF/US")
    return normalize_records(frame, "ETF/US")


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    combined = load_kr_symbols() + load_kr_etfs() + load_us_symbols() + load_us_etfs()
    deduped: dict[tuple[str, str], dict[str, str]] = {}

    for item in combined:
        deduped[(item["market"], item["symbol"])] = item

    stocks = sorted(deduped.values(), key=lambda item: (item["market"], item["symbol"]))
    OUTPUT_FILE.write_text(
        json.dumps(stocks, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    print(f"Wrote {len(stocks)} symbols to {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
