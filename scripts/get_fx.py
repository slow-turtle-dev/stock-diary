from __future__ import annotations

import json
from datetime import date, timedelta

import FinanceDataReader as fdr


def main() -> None:
    start = date.today() - timedelta(days=14)
    frame = fdr.DataReader("USD/KRW", start.isoformat())
    clean = frame.dropna(subset=["Close"])

    if clean.empty:
        print(json.dumps({"rate": None}, ensure_ascii=False))
        return

    last_row = clean.tail(1)
    quote_date = last_row.index[-1].date().isoformat()
    rate = float(last_row["Close"].iloc[-1])
    print(
        json.dumps(
          {
              "rate": rate,
              "asOf": quote_date,
              "source": "FinanceDataReader",
          },
          ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
