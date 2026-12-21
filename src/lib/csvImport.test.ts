import { describe, expect, it } from "vitest";
import { parseTradingViewCsv, splitCsvLine, symbolFromFilename } from "./csvImport";

const HEADER =
  "time,open,high,low,close,Signal (1=yes),Footprint delta,Previous delta,Footprint buy volume,Footprint sell volume,Delta / |prev delta|,Previous buy volume,Previous sell volume";
// Real NST weekly figures from the footprint chart: 23 Nov week flips -3.23M -> +5.63M (1.74x) = signal;
// 14 Dec week flips -2.38M -> +1.19M (0.5x) = no signal.
const CSV = [
  HEADER,
  "1763337600,23,24,22,23.5,0,-3230000,1000000,5735000,8965000,NaN,6000000,5000000",
  "1763942400,23.5,25,23,24.8,1,5630000,-3230000,14330000,8700000,1.743,5735000,8965000",
  "1765152000,24.8,27,23,24.1,0,-2380000,-4510000,12410000,14790000,NaN,6830000,11340000",
  "1765756800,24.1,25,23,23.13,0,1190000,-2380000,10380000,9190000,0.5,12410000,14790000",
].join("\n");

describe("parseTradingViewCsv", () => {
  it("keeps only candles the indicator flagged, with all volumes", () => {
    const r = parseTradingViewCsv(CSV, { exchange: "ASX", ticker: "NST", tf: "1W" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.candles).toBe(4);
    expect(r.candlesWithFootprint).toBe(4);
    expect(r.rows).toHaveLength(1);
    const s = r.rows[0];
    expect(s.bar_time).toBe(new Date(1763942400 * 1000).toISOString());
    expect(s).toMatchObject({ ticker: "NST", timeframe: "1W", delta: 5630000, prev_delta: -3230000, buy: 14330000, sell: 8700000, prev_buy: 5735000, prev_sell: 8965000, ratio: 1.743, close: 24.8 });
  });

  it("accepts ISO time and prefixed column titles", () => {
    const csv = [
      "time,close,EP ΔRev: Signal (1=yes),EP ΔRev: Footprint delta,EP ΔRev: Previous delta,EP ΔRev: Footprint buy volume,EP ΔRev: Footprint sell volume",
      "2026-11-24T00:00:00Z,24.8,1,5630000,-3230000,14330000,8700000",
    ].join("\r\n");
    const r = parseTradingViewCsv(csv, { exchange: "ASX", ticker: "NST", tf: "W" });
    expect(r.ok && r.rows[0]).toMatchObject({ timeframe: "1W", bar_time: "2026-11-24T00:00:00.000Z", ratio: 5630000 / 3230000 });
  });

  it("explains when the indicator was not on the chart", () => {
    const r = parseTradingViewCsv("time,open,high,low,close\n1763337600,1,2,0.5,1.5", { exchange: "ASX", ticker: "NST", tf: "1W" });
    expect(r).toMatchObject({ ok: false });
    expect(!r.ok && r.error).toMatch(/indicator/);
  });

  it("rejects empty files", () => {
    expect(parseTradingViewCsv("", { exchange: "ASX", ticker: "X", tf: "1D" }).ok).toBe(false);
  });
});

describe("helpers", () => {
  it("splits quoted CSV", () => {
    expect(splitCsvLine('a,"b,c","d""e"')).toEqual(["a", "b,c", 'd"e']);
  });
  it("reads symbol and timeframe from TradingView file names", () => {
    expect(symbolFromFilename("ASX_NST, 1W_7a8b9.csv")).toEqual({ exchange: "ASX", ticker: "NST", tf: "1W" });
    expect(symbolFromFilename("ASX_BHP, 60_abc.csv")).toEqual({ exchange: "ASX", ticker: "BHP", tf: "60" });
    expect(symbolFromFilename("ASX_PLS, 1D.csv")).toEqual({ exchange: "ASX", ticker: "PLS", tf: "1D" });
    expect(symbolFromFilename("ASX_DLY_NST, 1W.csv")).toEqual({ exchange: "ASX", ticker: "NST", tf: "1W" });
    expect(symbolFromFilename("random.csv")).toBeNull();
  });
});
