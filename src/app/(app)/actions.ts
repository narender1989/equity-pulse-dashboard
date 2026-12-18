"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { cleanTicker } from "@/lib/format";

export async function addToPitch(formData: FormData) {
  const sym = cleanTicker(String(formData.get("symbol") ?? ""));
  if (!sym) return;
  const signalId = formData.get("signal_id");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("pitch_list").insert({
    exchange: sym.exchange,
    ticker: sym.ticker,
    signal_id: signalId ? Number(signalId) : null,
    note: String(formData.get("note") ?? "") || null,
    added_by: user.id,
  });
  revalidatePath("/", "layout");
}

export async function removeFromPitch(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("pitch_list").delete().eq("id", id);
  revalidatePath("/", "layout");
}

export async function addToWatchlist(formData: FormData) {
  const sym = cleanTicker(String(formData.get("symbol") ?? ""));
  if (!sym) return;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("watchlist").upsert({ exchange: sym.exchange, ticker: sym.ticker, added_by: user.id }, { onConflict: "exchange,ticker", ignoreDuplicates: true });
  revalidatePath("/", "layout");
}

export async function removeFromWatchlist(formData: FormData) {
  const sym = cleanTicker(String(formData.get("symbol") ?? ""));
  if (!sym) return;
  const supabase = await createClient();
  await supabase.from("watchlist").delete().eq("exchange", sym.exchange).eq("ticker", sym.ticker);
  revalidatePath("/", "layout");
}
