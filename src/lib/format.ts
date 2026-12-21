import { normalizeExchange } from "./exchange";
export type Signal = {
  id: number;
  exchange: string;
  ticker: string;
  timeframe: string;
  bar_time: string;
  close: number | null;
  prev_buy: number | null;
  prev_sell: number | null;
  prev_delta: number | null;
  buy: number | null;
  sell: number | null;
  delta: number | null;
  ratio: number | null;
  rule: string | null;
  received_at: string;
};

export const SIGNAL_COLUMNS =
  "id, exchange, ticker, timeframe, bar_time, close, prev_buy, prev_sell, prev_delta, buy, sell, delta, ratio, rule, received_at";

export function vol(v: number | null | undefined): string {
  if (v == null || Number.isNaN(Number(v))) return "–";
  const n = Number(v);
  const a = Math.abs(n);
  const s = a >= 1e6 ? (a / 1e6).toFixed(2) + "M" : a >= 1e3 ? Math.round(a / 1e3) + "k" : String(Math.round(a));
  return n < 0 ? "−" + s : s;
}

export function signedVol(v: number | null | undefined): string {
  if (v == null) return "–";
  return (Number(v) > 0 ? "+" : "") + vol(v);
}

export function price(v: number | null | undefined): string {
  if (v == null) return "–";
  const n = Number(v);
  return "$" + n.toFixed(n < 1 ? 3 : 2);
}

export function ratio(v: number | null | undefined): string {
  return v == null ? "–" : Number(v).toFixed(1) + "x";
}

export { tfLabel } from "./timeframes";

export function dateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Sydney",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function cleanTicker(input: string): { exchange: string; ticker: string } | null {
  const raw = input.trim().toUpperCase();
  const m = raw.match(/^(?:([A-Z]{2,10}(?:_DLY)?):)?([A-Z0-9.]{1,12})$/);
  if (!m) return null;
  return { exchange: normalizeExchange(m[1]), ticker: m[2] };
}

export function tvChartUrl(exchange: string, ticker: string): string {
  return `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(exchange + ":" + ticker)}`;
}

// Rows sent by scripts/send-test-signals.mjs (or any old test rows) are never real market data.
export function isTestSignal(s: { exchange: string; rule: string | null }): boolean {
  return s.exchange === "TEST" || s.rule === "TEST DATA";
}
