import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SIGNAL_COLUMNS, type Signal, dateTime, price, ratio, signedVol, tfLabel, vol } from "@/lib/format";

export const dynamic = "force-dynamic";
const PAGE = 50;

export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const page = Math.max(0, Number(p ?? 0) || 0);
  const supabase = await createClient();
  const { data, count } = await supabase
    .from("signals")
    .select(SIGNAL_COLUMNS, { count: "exact" })
    .order("bar_time", { ascending: false })
    .range(page * PAGE, page * PAGE + PAGE - 1);
  const rows = (data ?? []) as Signal[];
  const total = count ?? 0;

  return (
    <>
      <div>
        <h1 className="h1">Signal history</h1>
        <p className="mt-1 text-sm text-slate-600">Every delta reversal received, newest first. {total} in total.</p>
      </div>
      <div className="card overflow-x-auto">
        <table className="t min-w-[1000px]">
          <thead>
            <tr>
              <th scope="col">Candle (Sydney)</th>
              <th scope="col">Stock</th>
              <th scope="col">Timeframe</th>
              <th scope="col" className="text-right">Close</th>
              <th scope="col" className="text-right">Prev buy</th>
              <th scope="col" className="text-right">Prev sell</th>
              <th scope="col" className="text-right">Prev delta</th>
              <th scope="col" className="text-right">Buy</th>
              <th scope="col" className="text-right">Sell</th>
              <th scope="col" className="text-right">Delta</th>
              <th scope="col" className="text-right">Strength</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td>{dateTime(s.bar_time)}</td>
                <td>
                  <Link href={`/stock/${encodeURIComponent(`${s.exchange}:${s.ticker}`)}`} className="font-semibold text-blue-700 hover:underline">{s.ticker}</Link>
                </td>
                <td>{tfLabel(s.timeframe)}</td>
                <td className="text-right">{price(s.close)}</td>
                <td className="text-right">{vol(s.prev_buy)}</td>
                <td className="text-right">{vol(s.prev_sell)}</td>
                <td className="text-right text-orange-700">{signedVol(s.prev_delta)}</td>
                <td className="text-right">{vol(s.buy)}</td>
                <td className="text-right">{vol(s.sell)}</td>
                <td className="text-right text-blue-700">{signedVol(s.delta)}</td>
                <td className="text-right font-semibold">{ratio(s.ratio)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-8 text-center text-sm text-slate-600">No signals yet.</p>}
      </div>
      <div className="flex gap-2">
        {page > 0 && <Link className="btn-secondary" href={`/history?p=${page - 1}`}>← Newer</Link>}
        {(page + 1) * PAGE < total && <Link className="btn-secondary" href={`/history?p=${page + 1}`}>Older →</Link>}
      </div>
      <p className="text-xs text-slate-600">Coming next: price change 1, 5 and 20 days after each signal (needs a daily close feed).</p>
    </>
  );
}
