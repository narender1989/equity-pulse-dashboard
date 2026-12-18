import { describe, expect, it } from "vitest";
import type { Signal } from "./format";
import { buildMatrix, currentByTimeframe, latestPerTimeframe, normalizeTf, tfLabel, tfOrder } from "./timeframes";

let id = 0;
function sig(ticker: string, timeframe: string, bar_time: string, ratio: number): Signal {
  return {
    id: ++id, exchange: "ASX", ticker, timeframe, bar_time, ratio,
    close: 1, prev_buy: 1, prev_sell: 2, prev_delta: -1, buy: 3, sell: 1, delta: 2, rule: null, received_at: bar_time,
  };
}

describe("normalizeTf", () => {
  it("maps TradingView codes to canonical ids", () => {
    expect(normalizeTf("D")).toBe("1D");
    expect(normalizeTf("1d")).toBe("1D");
    expect(normalizeTf("W")).toBe("1W");
    expect(normalizeTf("M")).toBe("1M");
    expect(normalizeTf("060")).toBe("60");
    expect(normalizeTf("15")).toBe("15");
  });
  it("labels and orders timeframes", () => {
    expect(tfLabel("D")).toBe("Daily");
    expect(tfLabel("240")).toBe("4 hour");
    expect(tfLabel("7")).toBe("7");
    expect(tfOrder("5")).toBeLessThan(tfOrder("1D"));
    expect(tfOrder("weird")).toBe(999);
  });
});

describe("currentByTimeframe", () => {
  it("keeps only recent candles per timeframe, strongest first", () => {
    const list = [
      sig("BHP", "D", "2026-12-17T00:00:00Z", 2),
      sig("CBA", "D", "2026-12-17T00:00:00Z", 3),
      sig("OLD", "D", "2026-12-10T00:00:00Z", 5), // older session: excluded
      sig("BHP", "15", "2026-12-17T04:45:00Z", 1.8),
      sig("XRO", "15", "2026-12-17T03:00:00Z", 4), // more than 4 bars before newest 15m: excluded
    ];
    const cur = currentByTimeframe(list);
    expect([...cur.keys()]).toEqual(["15", "1D"]);
    expect(cur.get("1D")!.map((s) => s.ticker)).toEqual(["CBA", "BHP"]);
    expect(cur.get("15")!.map((s) => s.ticker)).toEqual(["BHP"]);
  });
});

describe("buildMatrix", () => {
  it("ranks stocks by how many timeframes agree, then strength", () => {
    const cur = new Map<string, Signal[]>([
      ["15", [sig("BHP", "15", "2026-12-17T04:45:00Z", 1.6)]],
      ["60", [sig("BHP", "60", "2026-12-17T04:00:00Z", 2.1), sig("CBA", "60", "2026-12-17T04:00:00Z", 4)]],
      ["1D", [sig("BHP", "1D", "2026-12-17T00:00:00Z", 1.9)]],
    ]);
    const m = buildMatrix(cur);
    expect(m.map((r) => [r.ticker, r.count])).toEqual([["BHP", 3], ["CBA", 1]]);
    expect(m[0].maxRatio).toBe(2.1);
    expect(Object.keys(m[0].cells).sort()).toEqual(["15", "1D", "60"]);
  });
});

describe("latestPerTimeframe", () => {
  it("returns the newest signal for each timeframe in order", () => {
    const out = latestPerTimeframe([
      sig("BHP", "D", "2026-12-10T00:00:00Z", 2),
      sig("BHP", "1D", "2026-12-17T00:00:00Z", 1.7),
      sig("BHP", "60", "2026-12-16T03:00:00Z", 2.5),
    ]);
    expect(out.map((o) => [o.tf, o.signal.bar_time])).toEqual([
      ["60", "2026-12-16T03:00:00Z"],
      ["1D", "2026-12-17T00:00:00Z"],
    ]);
  });
});
