import type { Signal } from "./format";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// Timeframes the desk scans, shortest first. ids match TradingView's timeframe.period after normalizeTf().
// windowMs = how far back from the newest candle a signal still counts as "current" for that timeframe.
export const TIMEFRAMES = [
  { id: "5", label: "5 min", short: "5m", windowMs: 4 * 5 * MIN },
  { id: "15", label: "15 min", short: "15m", windowMs: 4 * 15 * MIN },
  { id: "30", label: "30 min", short: "30m", windowMs: 4 * 30 * MIN },
  { id: "60", label: "1 hour", short: "1h", windowMs: 4 * HOUR },
  { id: "240", label: "4 hour", short: "4h", windowMs: 20 * HOUR },
  { id: "1D", label: "Daily", short: "D", windowMs: 20 * HOUR },
  { id: "1W", label: "Weekly", short: "W", windowMs: 6 * DAY },
  { id: "1M", label: "Monthly", short: "M", windowMs: 25 * DAY },
] as const;

export type TimeframeId = (typeof TIMEFRAMES)[number]["id"];

const BY_ID = new Map<string, (typeof TIMEFRAMES)[number]>(TIMEFRAMES.map((t) => [t.id, t]));

// TradingView sends "D", "W", "M" for daily/weekly/monthly and minutes as numbers ("60" = 1 hour).
export function normalizeTf(tf: string): string {
  const t = tf.trim().toUpperCase();
  if (t === "D" || t === "1D") return "1D";
  if (t === "W" || t === "1W") return "1W";
  if (t === "M" || t === "1M") return "1M";
  if (/^\d+$/.test(t)) return String(Number(t));
  return t;
}

export function tfInfo(tf: string) {
  return BY_ID.get(normalizeTf(tf));
}

export function tfLabel(tf: string): string {
  return tfInfo(tf)?.label ?? tf;
}

export function tfShort(tf: string): string {
  return tfInfo(tf)?.short ?? tf;
}

// Sort known timeframes shortest first, unknown ones last.
export function tfOrder(tf: string): number {
  const i = TIMEFRAMES.findIndex((t) => t.id === normalizeTf(tf));
  return i === -1 ? 999 : i;
}

// For each timeframe, keep only signals from its most recent candles (see windowMs).
export function currentByTimeframe(signals: Signal[]): Map<string, Signal[]> {
  const byTf = new Map<string, Signal[]>();
  for (const s of signals) {
    const tf = normalizeTf(s.timeframe);
    const list = byTf.get(tf) ?? [];
    list.push(s);
    byTf.set(tf, list);
  }
  const out = new Map<string, Signal[]>();
  for (const [tf, list] of byTf) {
    const latest = Math.max(...list.map((s) => new Date(s.bar_time).getTime()));
    const win = tfInfo(tf)?.windowMs ?? DAY;
    const current = list
      .filter((s) => new Date(s.bar_time).getTime() >= latest - win)
      .sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0));
    out.set(tf, current);
  }
  return new Map([...out.entries()].sort((a, b) => tfOrder(a[0]) - tfOrder(b[0])));
}

export type MatrixRow = {
  exchange: string;
  ticker: string;
  cells: Record<string, Signal>;
  count: number;
  maxRatio: number;
};

// One row per stock, one cell per timeframe where it has a current signal (strongest one kept).
export function buildMatrix(current: Map<string, Signal[]>): MatrixRow[] {
  const rows = new Map<string, MatrixRow>();
  for (const [tf, list] of current) {
    for (const s of list) {
      const key = `${s.exchange}:${s.ticker}`;
      const row = rows.get(key) ?? { exchange: s.exchange, ticker: s.ticker, cells: {}, count: 0, maxRatio: 0 };
      const prev = row.cells[tf];
      if (!prev || (s.ratio ?? 0) > (prev.ratio ?? 0)) {
        if (!prev) row.count += 1;
        row.cells[tf] = s;
      }
      row.maxRatio = Math.max(row.maxRatio, s.ratio ?? 0);
      rows.set(key, row);
    }
  }
  return [...rows.values()].sort((a, b) => b.count - a.count || b.maxRatio - a.maxRatio || a.ticker.localeCompare(b.ticker));
}

// Latest signal per timeframe for one stock.
export function latestPerTimeframe(signals: Signal[]): { tf: string; signal: Signal }[] {
  const best = new Map<string, Signal>();
  for (const s of signals) {
    const tf = normalizeTf(s.timeframe);
    const cur = best.get(tf);
    if (!cur || new Date(s.bar_time) > new Date(cur.bar_time)) best.set(tf, s);
  }
  return [...best.entries()].map(([tf, signal]) => ({ tf, signal })).sort((a, b) => tfOrder(a.tf) - tfOrder(b.tf));
}
