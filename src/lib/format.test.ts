import { describe, expect, it } from "vitest";
import { cleanTicker, price, ratio, signedVol, tfLabel, tvChartUrl, vol } from "./format";

describe("cleanTicker", () => {
  it("defaults to ASX and uppercases", () => {
    expect(cleanTicker(" bhp ")).toEqual({ exchange: "ASX", ticker: "BHP" });
    expect(cleanTicker("ASX_DLY:NST")).toEqual({ exchange: "ASX", ticker: "NST" });
  });
  it("keeps an explicit exchange", () => {
    expect(cleanTicker("nasdaq:aapl")).toEqual({ exchange: "NASDAQ", ticker: "AAPL" });
  });
  it("allows dots in tickers", () => {
    expect(cleanTicker("BRK.B")).toEqual({ exchange: "ASX", ticker: "BRK.B" });
  });
  it("rejects junk", () => {
    expect(cleanTicker("")).toBeNull();
    expect(cleanTicker("BHP CBA")).toBeNull();
    expect(cleanTicker("<script>")).toBeNull();
    expect(cleanTicker("ASX:")).toBeNull();
  });
});

describe("number formatting", () => {
  it("formats volumes", () => {
    expect(vol(1_580_000)).toBe("1.58M");
    expect(vol(-95_000)).toBe("−95k");
    expect(vol(512)).toBe("512");
    expect(vol(null)).toBe("–");
  });
  it("adds a plus sign to positive deltas", () => {
    expect(signedVol(302_000)).toBe("+302k");
    expect(signedVol(-1_210_000)).toBe("−1.21M");
  });
  it("formats prices and ratios", () => {
    expect(price(2.84)).toBe("$2.84");
    expect(price(0.045)).toBe("$0.045");
    expect(ratio(2.6)).toBe("2.6x");
    expect(ratio(null)).toBe("–");
  });
  it("labels timeframes", () => {
    expect(tfLabel("1D")).toBe("Daily");
    expect(tfLabel("60")).toBe("1 hour");
    expect(tfLabel("7")).toBe("7");
  });
  it("builds an encoded TradingView chart link", () => {
    expect(tvChartUrl("ASX", "BHP")).toBe("https://www.tradingview.com/chart/?symbol=ASX%3ABHP");
  });
});

import { isTestSignal } from "./format";
describe("isTestSignal", () => {
  it("flags test exchange or test rule only", () => {
    expect(isTestSignal({ exchange: "TEST", rule: null })).toBe(true);
    expect(isTestSignal({ exchange: "ASX", rule: "TEST DATA" })).toBe(true);
    expect(isTestSignal({ exchange: "ASX", rule: "Delta vs delta" })).toBe(false);
  });
});
