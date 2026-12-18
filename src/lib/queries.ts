import "server-only";
import { createClient } from "@/lib/supabase/server";
import { SIGNAL_COLUMNS, type Signal } from "@/lib/format";

export async function getPitchIds(): Promise<Record<string, number>> {
  const supabase = await createClient();
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const { data } = await supabase.from("pitch_list").select("id, exchange, ticker").gte("created_at", since);
  const out: Record<string, number> = {};
  (data ?? []).forEach((p) => (out[`${p.exchange}:${p.ticker}`] = p.id));
  return out;
}

export async function getTimeframes(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("signals").select("timeframe").order("bar_time", { ascending: false }).limit(500);
  return Array.from(new Set((data ?? []).map((r) => r.timeframe)));
}

// Signals from the most recent session for a timeframe.
export async function getLatestSignals(tf: string): Promise<{ signals: Signal[]; latest: string | null }> {
  const supabase = await createClient();
  const { data: last } = await supabase.from("signals").select("bar_time").eq("timeframe", tf).order("bar_time", { ascending: false }).limit(1);
  const latest = last?.[0]?.bar_time ?? null;
  if (!latest) return { signals: [], latest: null };
  const from = new Date(new Date(latest).getTime() - 20 * 3600e3).toISOString();
  const { data } = await supabase.from("signals").select(SIGNAL_COLUMNS).eq("timeframe", tf).gte("bar_time", from).order("ratio", { ascending: false });
  return { signals: (data ?? []) as Signal[], latest };
}
