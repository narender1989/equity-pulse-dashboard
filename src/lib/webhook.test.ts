import { describe, expect, it } from "vitest";
import { num, parseSignalPayload, safeEqual } from "./webhook";

const SECRET = "test-secret-123";
const good = {
  secret: SECRET,
  exchange: "ASX",
  ticker: "bhp",
  tf: "1D",
  time: 1766016000000,
  close: 45.12,
  prev_buy: 1000,
  prev_sell: 3000,
  prev_delta: -2000,
  buy: 9000,
  sell: 3500,
  delta: 5500,
  ratio: 2.75,
  rule: "Delta vs delta",
};

describe("parseSignalPayload", () => {
  it("accepts a valid alert and normalises it", () => {
    const r = parseSignalPayload(JSON.stringify(good), SECRET);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.row.ticker).toBe("BHP");
    expect(r.row.timeframe).toBe("1D");
    expect(r.row.bar_time).toBe(new Date(good.time).toISOString());
    expect(r.row.delta).toBe(5500);
    expect(r.row.prev_delta).toBe(-2000);
    expect(r.row.raw).not.toHaveProperty("secret");
  });

  it("stores delayed-feed alerts (ASX_DLY) under ASX", () => {
    const r = parseSignalPayload(JSON.stringify({ ...good, exchange: "ASX_DLY" }), SECRET);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.row.exchange).toBe("ASX");
  });

  it("rejects a wrong secret with 401", () => {
    const r = parseSignalPayload(JSON.stringify({ ...good, secret: "nope" }), SECRET);
    expect(r).toMatchObject({ ok: false, status: 401 });
  });

  it("rejects a missing secret with 401", () => {
    const { secret: _s, ...noSecret } = good;
    void _s;
    expect(parseSignalPayload(JSON.stringify(noSecret), SECRET)).toMatchObject({ ok: false, status: 401 });
  });

  it("returns 500 when the server secret is not configured", () => {
    expect(parseSignalPayload(JSON.stringify(good), undefined)).toMatchObject({ ok: false, status: 500 });
  });

  it("rejects invalid JSON and non-objects with 400", () => {
    expect(parseSignalPayload("not json", SECRET)).toMatchObject({ status: 400 });
    expect(parseSignalPayload("[1,2]", SECRET)).toMatchObject({ status: 400 });
    expect(parseSignalPayload("null", SECRET)).toMatchObject({ status: 400 });
  });

  it("rejects oversized bodies with 413", () => {
    const big = JSON.stringify({ ...good, pad: "x".repeat(20_000) });
    expect(parseSignalPayload(big, SECRET)).toMatchObject({ status: 413 });
  });

  it("rejects bad tickers, timeframes and times", () => {
    expect(parseSignalPayload(JSON.stringify({ ...good, ticker: "BHP; drop table" }), SECRET)).toMatchObject({ status: 400 });
    expect(parseSignalPayload(JSON.stringify({ ...good, ticker: "" }), SECRET)).toMatchObject({ status: 400 });
    expect(parseSignalPayload(JSON.stringify({ ...good, tf: "" }), SECRET)).toMatchObject({ status: 400 });
    expect(parseSignalPayload(JSON.stringify({ ...good, time: "abc" }), SECRET)).toMatchObject({ status: 400 });
    expect(parseSignalPayload(JSON.stringify({ ...good, time: 1234 }), SECRET)).toMatchObject({ status: 400 });
  });

  it("defaults exchange to ASX and turns Pine nulls into null", () => {
    const { exchange: _e, ...noEx } = good;
    void _e;
    const r = parseSignalPayload(JSON.stringify({ ...noEx, prev_buy: null, close: "NaN" }), SECRET);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.row.exchange).toBe("ASX");
    expect(r.row.prev_buy).toBeNull();
    expect(r.row.close).toBeNull();
  });
});

describe("helpers", () => {
  it("safeEqual compares exactly", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
  it("num handles edge cases", () => {
    expect(num("12.5")).toBe(12.5);
    expect(num("")).toBeNull();
    expect(num(undefined)).toBeNull();
    expect(num(Infinity)).toBeNull();
    expect(num(0)).toBe(0);
  });
});

describe("timeframe normalisation in webhook", () => {
  it("stores TradingView's D as 1D", () => {
    const r = parseSignalPayload(JSON.stringify({ ...good, tf: "D" }), SECRET);
    expect(r.ok && r.row.timeframe).toBe("1D");
  });
});
