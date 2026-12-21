import { timingSafeEqual } from "node:crypto";
import { normalizeExchange } from "./exchange";
import { normalizeTf } from "./timeframes";

export const MAX_BODY_BYTES = 10_000;

export type SignalRow = {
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
  raw: Record<string, unknown>;
};

export type ParseResult = { ok: true; row: SignalRow } | { ok: false; status: number; error: string };

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// Validates a TradingView alert body sent by the EP Pine indicator.
export function parseSignalPayload(text: string, secret: string | undefined): ParseResult {
  if (!secret) return { ok: false, status: 500, error: "not configured" };
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) return { ok: false, status: 413, error: "too large" };

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return { ok: false, status: 400, error: "invalid json" };
  }

  if (typeof body.secret !== "string" || !safeEqual(body.secret, secret)) {
    return { ok: false, status: 401, error: "unauthorized" };
  }

  const ticker = String(body.ticker ?? "").toUpperCase().trim();
  const exchange = normalizeExchange(body.exchange);
  const tf = normalizeTf(String(body.tf ?? ""));
  const t = num(body.time);
  if (!/^[A-Z0-9.]{1,12}$/.test(ticker) || !/^[A-Z0-9_]{1,20}$/.test(exchange) || !/^[A-Z0-9]{1,6}$/i.test(tf) || t === null) {
    return { ok: false, status: 400, error: "missing or bad ticker, exchange, tf or time" };
  }
  const barTime = new Date(t);
  if (Number.isNaN(barTime.getTime()) || t < Date.UTC(2000, 0, 1)) {
    return { ok: false, status: 400, error: "bad time" };
  }

  const { secret: _drop, ...raw } = body;
  void _drop;

  return {
    ok: true,
    row: {
      exchange,
      ticker,
      timeframe: tf,
      bar_time: barTime.toISOString(),
      close: num(body.close),
      prev_buy: num(body.prev_buy),
      prev_sell: num(body.prev_sell),
      prev_delta: num(body.prev_delta),
      buy: num(body.buy),
      sell: num(body.sell),
      delta: num(body.delta),
      ratio: num(body.ratio),
      rule: body.rule ? String(body.rule).slice(0, 60) : null,
      raw,
    },
  };
}
