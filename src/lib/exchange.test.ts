import { describe, expect, it } from "vitest";
import { normalizeExchange } from "./exchange";

describe("normalizeExchange", () => {
  it("strips TradingView's delayed-data suffix", () => {
    expect(normalizeExchange("ASX_DLY")).toBe("ASX");
    expect(normalizeExchange("asx_dly")).toBe("ASX");
  });
  it("keeps normal exchanges and defaults to ASX", () => {
    expect(normalizeExchange("ASX")).toBe("ASX");
    expect(normalizeExchange("TEST")).toBe("TEST");
    expect(normalizeExchange("")).toBe("ASX");
    expect(normalizeExchange(undefined)).toBe("ASX");
  });
});
