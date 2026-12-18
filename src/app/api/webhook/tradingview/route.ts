import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// Receives alerts from the "EP Bullish Delta Reversal (Footprint)" Pine indicator.
// TradingView cannot send custom headers, so the shared secret travels in the JSON body.
type Payload = {
  secret?: string;
  exchange?: string;
  ticker?: string;
  tf?: string;
  time?: number | string;
  close?: number;
  prev_buy?: number;
  prev_sell?: number;
  prev_delta?: number;
  buy?: number;
  sell?: number;
  delta?: number;
  ratio?: number;
  rule?: string;
};

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

const num = (v: unknown) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

export async function POST(req: Request) {
  const expected = process.env.TRADINGVIEW_WEBHOOK_SECRET;
  if (!expected) return NextResponse.json({ error: "not configured" }, { status: 500 });

  let body: Payload;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  if (typeof body.secret !== "string" || !safeEqual(body.secret, expected)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const ticker = String(body.ticker ?? "").toUpperCase().trim();
  const exchange = String(body.exchange ?? "ASX").toUpperCase().trim();
  const tf = String(body.tf ?? "").trim();
  const t = num(body.time);
  if (!/^[A-Z0-9.]{1,12}$/.test(ticker) || !/^[A-Z0-9_]{1,20}$/.test(exchange) || !tf || t === null) {
    return NextResponse.json({ error: "missing ticker, exchange, tf or time" }, { status: 400 });
  }

  const { secret: _drop, ...raw } = body;
  void _drop;
  const row = {
    exchange,
    ticker,
    timeframe: tf,
    bar_time: new Date(t).toISOString(),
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
  };

  const { error } = await createAdminClient().from("signals").upsert(row, { onConflict: "exchange,ticker,timeframe,bar_time" });
  if (error) return NextResponse.json({ error: "db error" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
