import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { dateTime, price, ratio, signedVol } from "@/lib/format";
import { removeFromPitch } from "../actions";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  exchange: string;
  ticker: string;
  note: string | null;
  created_at: string;
  signals: { close: number | null; ratio: number | null; delta: number | null; bar_time: string } | null;
};

export default async function PitchPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("pitch_list")
    .select("id, exchange, ticker, note, created_at, signals(close, ratio, delta, bar_time)")
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <div>
        <h1 className="h1">Pitch list</h1>
        <p className="mt-1 text-sm text-slate-600">Stocks the desk has picked to discuss with clients. Shared by the whole team.</p>
      </div>
      {rows.length === 0 ? (
        <div className="card border-dashed p-8 text-center text-sm text-slate-600">No stocks yet. Use &quot;Add to pitch&quot; on the signals table or a stock page.</div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
          {rows.map((r) => (
            <div key={r.id} className="card flex flex-col gap-1.5 p-4">
              <div className="flex items-center justify-between">
                <b className="text-lg">{r.ticker}</b>
                <span className="text-sm font-bold text-blue-700">{ratio(r.signals?.ratio)}</span>
              </div>
              <div className="text-sm text-slate-600">
                {r.exchange} · close {price(r.signals?.close)} · delta {signedVol(r.signals?.delta)}
              </div>
              <div className="text-xs text-slate-500">Added {dateTime(r.created_at)}</div>
              <div className="mt-2 flex gap-2">
                <Link href={`/stock/${encodeURIComponent(`${r.exchange}:${r.ticker}`)}`} className="btn-secondary flex-1">Open</Link>
                <form action={removeFromPitch} className="flex-1">
                  <input type="hidden" name="id" value={r.id} />
                  <button className="btn-secondary w-full !text-orange-700">Remove</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="max-w-3xl text-xs leading-relaxed text-slate-600">
        General advice warning: this information does not take into account any client&apos;s objectives, financial situation or needs. [Equity Pulse AFSL and disclaimer text to be supplied.]
      </p>
    </>
  );
}
