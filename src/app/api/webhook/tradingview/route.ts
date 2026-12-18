import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseSignalPayload } from "@/lib/webhook";

export const runtime = "nodejs";

// Receives alerts from the "EP Bullish Delta Reversal (Footprint)" Pine indicator.
// TradingView cannot send custom headers, so the shared secret travels in the JSON body.
export async function POST(req: Request) {
  const result = parseSignalPayload(await req.text(), process.env.TRADINGVIEW_WEBHOOK_SECRET);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });

  const { error } = await createAdminClient().from("signals").upsert(result.row, { onConflict: "exchange,ticker,timeframe,bar_time" });
  if (error) {
    console.error("webhook insert failed", error.message);
    return NextResponse.json({ error: "db error" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
