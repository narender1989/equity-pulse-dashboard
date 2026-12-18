import "server-only";
import { createClient } from "@/lib/supabase/server";
import { SIGNAL_COLUMNS, type Signal } from "@/lib/format";
import { currentByTimeframe } from "@/lib/timeframes";

export async function getPitchIds(): Promise<Record<string, number>> {
  const supabase = await createClient();
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const { data } = await supabase.from("pitch_list").select("id, exchange, ticker").gte("created_at", since);
  const out: Record<string, number> = {};
  (data ?? []).forEach((p) => (out[`${p.exchange}:${p.ticker}`] = p.id));
  return out;
}

// Recent signals for every timeframe, trimmed to each timeframe's current candles.
export async function getCurrentSignals(): Promise<Map<string, Signal[]>> {
  const supabase = await createClient();
  const since = new Date(Date.now() - 35 * 864e5).toISOString();
  const { data } = await supabase
    .from("signals")
    .select(SIGNAL_COLUMNS)
    .gte("bar_time", since)
    .order("bar_time", { ascending: false })
    .limit(5000);
  return currentByTimeframe((data ?? []) as Signal[]);
}
