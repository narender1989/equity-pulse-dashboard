import { normalizeExchange } from "./exchange";
import { normalizeTf } from "./timeframes";
import type { SignalRow } from "./webhook";

// Column titles written by pine/ep_delta_reversal.pine (plot titles). Matched case-insensitively.
const COLS = {
  signal: "signal (1=yes)",
  delta: "footprint delta",
  prevDelta: "previous delta",
  buy: "footprint buy volume",
  sell: "footprint sell volume",
  ratio: "delta / |prev delta|",
  prevBuy: "previous buy volume",
  prevSell: "previous sell volume",
} as const;

export type CsvImportResult =
  | { ok: true; rows: SignalRow[]; candles: number; candlesWithFootprint: number }
  | { ok: false; error: string };

export function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

// TradingView names exports like "ASX_NST, 1W_1a2b3.csv" (or "ASX_DLY_NST, 1W.csv" on delayed data).
export function symbolFromFilename(name: string): { exchange: string; ticker: string; tf: string } | null {
  const m = name.match(/^([A-Z0-9]+(?:_DLY)?)_([A-Z0-9.]+),\s*([0-9]*[A-Z]?|[0-9]+)(?:_|\.|\s|$)/i);
  if (!m) return null;
  return { exchange: normalizeExchange(m[1]), ticker: m[2].toUpperCase(), tf: normalizeTf(m[3]) };
}

function parseTime(v: string): number | null {
  if (!v) return null;
  if (/^\d+(\.\d+)?$/.test(v)) {
    const n = Number(v);
    return n < 1e12 ? n * 1000 : n; // seconds or milliseconds
  }
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : t;
}

const n = (v: string | undefined): number | null => {
  if (v === undefined || v === "" || v.toLowerCase() === "nan") return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
};

export function parseTradingViewCsv(
  text: string,
  meta: { exchange: string; ticker: string; tf: string },
): CsvImportResult {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length < 2) return { ok: false, error: "The file is empty." };

  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const find = (key: string) => header.findIndex((h) => h === key || h.endsWith(": " + key) || h.endsWith(key));
  const idx = {
    time: header.findIndex((h) => h === "time"),
    close: header.findIndex((h) => h === "close"),
    signal: find(COLS.signal),
    delta: find(COLS.delta),
    prevDelta: find(COLS.prevDelta),
    buy: find(COLS.buy),
    sell: find(COLS.sell),
    ratio: find(COLS.ratio),
    prevBuy: find(COLS.prevBuy),
    prevSell: find(COLS.prevSell),
  };
  if (idx.time === -1) return { ok: false, error: "No 'time' column. Export with TradingView's 'Export chart data'." };
  const missing = (["signal", "delta", "prevDelta", "buy", "sell"] as const).filter((k) => idx[k] === -1);
  if (missing.length) {
    return { ok: false, error: "The EP Bullish Delta Reversal indicator columns are missing. Add the indicator to the chart before exporting." };
  }

  const rows: SignalRow[] = [];
  let candles = 0;
  let withFp = 0;
  for (const line of lines.slice(1)) {
    const c = splitCsvLine(line);
    const t = parseTime(c[idx.time]);
    if (t === null) continue;
    candles++;
    const delta = n(c[idx.delta]);
    if (delta !== null) withFp++;
    if (n(c[idx.signal]) !== 1) continue;
    const prevDelta = n(c[idx.prevDelta]);
    rows.push({
      exchange: meta.exchange,
      ticker: meta.ticker,
      timeframe: normalizeTf(meta.tf),
      bar_time: new Date(t).toISOString(),
      close: idx.close === -1 ? null : n(c[idx.close]),
      prev_buy: idx.prevBuy === -1 ? null : n(c[idx.prevBuy]),
      prev_sell: idx.prevSell === -1 ? null : n(c[idx.prevSell]),
      prev_delta: prevDelta,
      buy: n(c[idx.buy]),
      sell: n(c[idx.sell]),
      delta,
      ratio: idx.ratio !== -1 ? n(c[idx.ratio]) : delta !== null && prevDelta ? delta / Math.abs(prevDelta) : null,
      rule: "CSV import",
      raw: { source: "tradingview_csv" },
    });
  }
  return { ok: true, rows, candles, candlesWithFootprint: withFp };
}
