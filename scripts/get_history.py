from __future__ import annotations

import json
import sys
from datetime import date, timedelta

import FinanceDataReader as fdr
import pandas as pd

US_MARKETS = {"NASDAQ", "NYSE", "AMEX"}


def load_payload() -> dict[str, str]:
    raw = sys.stdin.read().strip()
    return json.loads(raw) if raw else {}


def resolve_start_date(period: str) -> date:
    today = date.today()
    if period == "week":
        return today - timedelta(days=7)
    if period == "month":
        return today - timedelta(days=31)
    if period == "year":
        return today - timedelta(days=370)
    return today - timedelta(days=31)


def resolve_history_symbol(symbol: str, market: str) -> str:
    if market in US_MARKETS:
        return f"{market}:{symbol}"
    return symbol


def build_points(symbol: str, market: str, period: str) -> list[dict[str, object]]:
    start = resolve_start_date(period)
    resolved_symbol = resolve_history_symbol(symbol, market)
    frame = fdr.DataReader(resolved_symbol, start.isoformat())
    if frame.empty:
        return []

    if period == "year":
        grouped = frame.groupby(frame.index.to_period("M"), sort=True)
        monthly_rows = grouped.tail(1)
        close_frame = monthly_rows[["Close"]].copy()
    else:
        close_frame = frame[["Close"]].copy()

    points: list[dict[str, object]] = []
    for index, row in close_frame.tail(24 if period == "year" else 31).iterrows():
        timestamp = pd.Timestamp(index).to_pydatetime()
        points.append(
            {
                "timestamp": int(timestamp.timestamp() * 1000),
                "value": float(row["Close"]),
            }
        )

    return points


def main() -> None:
    payload = load_payload()
    symbol = str(payload.get("symbol", "")).strip().upper()
    market = str(payload.get("market", "")).strip().upper()
    period = str(payload.get("period", "month")).strip().lower()

    if not symbol or not market:
        sys.stdout.write(json.dumps({"points": []}, ensure_ascii=False))
        return

    try:
        points = build_points(symbol, market, period)
        sys.stdout.write(json.dumps({"points": points}, ensure_ascii=False))
    except Exception as error:  # noqa: BLE001
        sys.stdout.write(json.dumps({"error": str(error), "points": []}, ensure_ascii=False))


if __name__ == "__main__":
    main()
