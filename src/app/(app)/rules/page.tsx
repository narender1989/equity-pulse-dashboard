import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { addToWatchlist, removeFromWatchlist } from "../actions";

export const dynamic = "force-dynamic";

export default async function RulesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("watchlist").select("exchange, ticker, created_at").order("ticker");
  const watch = data ?? [];

  return (
    <>
      <h1 className="h1">Signal rules</h1>
      <div className="flex flex-wrap gap-4">
        <section className="card flex min-w-0 flex-[1_1_360px] flex-col gap-3 p-5 text-sm leading-relaxed">
          <h2 className="text-base font-semibold">Bullish delta reversal</h2>
          <p>Calculated in TradingView by the &quot;EP Bullish Delta Reversal (Footprint)&quot; indicator, using Volume Footprint data only.</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Previous candle delta is negative.</li>
            <li>Current candle delta is positive.</li>
            <li>Current delta is more than <b>1.5×</b> the previous candle&apos;s negative delta (switchable to buy volume vs previous sell volume).</li>
          </ol>
          <p className="text-slate-600">To change the multiple or rule, edit the indicator&apos;s settings in TradingView and recreate the alert. The rule used is stored with every signal.</p>
        </section>
        <section className="card flex min-w-0 flex-[1_1_360px] flex-col gap-3 p-5 text-sm">
          <h2 className="text-base font-semibold">Scan watchlist ({watch.length})</h2>
          <p className="text-slate-600">Stocks the desk wants scanned. An admin mirrors this list into the TradingView watchlist that carries the alert.</p>
          <form action={addToWatchlist} className="flex gap-2">
            <label className="sr-only" htmlFor="sym">Ticker</label>
            <input id="sym" name="symbol" placeholder="BHP or ASX:BHP" required className="input flex-1 uppercase" />
            <button className="btn-primary">Add</button>
          </form>
          <ul className="flex flex-wrap gap-2">
            {watch.map((w) => (
              <li key={`${w.exchange}:${w.ticker}`} className="flex items-center gap-1 rounded-full border border-slate-300 bg-white pl-3 text-sm font-semibold">
                <Link href={`/stock/${encodeURIComponent(`${w.exchange}:${w.ticker}`)}`}>{w.ticker}</Link>
                <form action={removeFromWatchlist}>
                  <input type="hidden" name="symbol" value={`${w.exchange}:${w.ticker}`} />
                  <button aria-label={`Remove ${w.ticker}`} className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:text-red-700">×</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
