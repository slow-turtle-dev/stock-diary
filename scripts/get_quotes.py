from __future__ import annotations

import json
import sys
from datetime import date, timedelta

import FinanceDataReader as fdr


def load_payload() -> list[dict[str, str]]:
    raw = sys.stdin.read().strip()
    if not raw:
        return []

    payload = json.loads(raw)
    items = payload.get("items", [])
    return items if isinstance(items, list) else []


US_MARKETS = {"NASDAQ", "NYSE", "AMEX"}


def resolve_quote_symbol(symbol: str, market: str) -> str:
    if market in US_MARKETS:
        return f"{market}:{symbol}"
    return symbol


def read_quote(symbol: str, market: str) -> dict[str, object] | None:
    start = date.today() - timedelta(days=14)
    resolved_symbol = resolve_quote_symbol(symbol, market)
    frame = fdr.DataReader(resolved_symbol, start.isoformat())
    if frame.empty:
        return None

    last_row = frame.tail(1)
    quote_date = last_row.index[-1].date().isoformat()
    close_price = float(last_row["Close"].iloc[-1])

    return {
        "price": close_price,
        "asOf": quote_date,
        "source": "FinanceDataReader",
    }


def main() -> None:
    items = load_payload()
    results: dict[str, dict[str, object]] = {}

    for item in items:
        symbol = str(item.get("symbol", "")).strip().upper()
        market = str(item.get("market", "")).strip().upper()

        if not symbol:
            continue

        key = f"{market}:{symbol}"

        try:
            quote = read_quote(symbol, market)
            if quote is not None:
                results[key] = quote
        except Exception as error:  # noqa: BLE001
            results[key] = {
                "error": str(error),
            }

    sys.stdout.write(json.dumps({"quotes": results}, ensure_ascii=False))


if __name__ == "__main__":
    main()
