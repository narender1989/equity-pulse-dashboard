// TradingView names delayed-data feeds with a suffix, e.g. "ASX_DLY" for delayed ASX.
// Store every signal under the real exchange so delayed and real-time data never split.
export function normalizeExchange(raw: unknown): string {
  const e = String(raw ?? "").toUpperCase().trim();
  if (!e) return "ASX";
  return e.replace(/_(DLY|DELAYED)$/, "");
}
