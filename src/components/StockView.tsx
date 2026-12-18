import { createClient } from "@/lib/supabase/server";
import { SIGNAL_COLUMNS, type Signal, dateTime, price, ratio, signedVol, tfLabel, tvChartUrl, vol } from "@/lib/format";
import { getPitchIds } from "@/lib/queries";
import { addToWatchlist, removeFromWatchlist } from "@/app/(app)/actions";
import PitchButton from "./PitchButton";
import { latestPerTimeframe } from "@/lib/timeframes";

export default async function StockView({ exchange, ticker }: { exchange: string; ticker: string }) {
  const supabase = await createClient();
  const sym = `${exchange}:${ticker}`;
  const [{ data }, { data: watch }, pitchIds] = await Promise.all([
    supabase.from("signals").select(SIGNAL_COLUMNS).eq("exchange", exchange).eq("ticker", ticker).order("bar_time", { ascending: false }).limit(50),
    supabase.from("watchlist").select("ticker").eq("exchange", exchange).eq("ticker", ticker).maybeSingle(),
    getPitchIds(),
  ]);
  const signals = (data ?? []) as Signal[];
  const last = signals[0];
  const inWatch = Boolean(watch);
  const perTf = latestPerTimeframe(signals);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-slate-600">{sym}</div>
          <h1 className="h1">{ticker}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href={tvChartUrl(exchange, ticker)} target="_blank" rel="noopener noreferrer" className="btn-secondary">
            Open live chart in TradingView ↗
          </a>
          <form action={inWatch ? removeFromWatchlist : addToWatchlist}>
            <input type="hidden" name="symbol" value={sym} />
            <button className="btn-secondary">{inWatch ? "✓ On scan watchlist" : "+ Add to scan watchlist"}</button>
          </form>
          <PitchButton symbol={sym} signalId={last?.id} pitchId={pitchIds[sym]} />
        </div>
      </div>

      {last ? (
        <div className="flex flex-wrap gap-4">
          <section className="card min-w-0 flex-[2_1_480px] p-5">
            <h2 className="text-base font-semibold">Latest signal · {tfLabel(last.timeframe)} candle of {dateTime(last.bar_time)}</h2>
            <p className="mt-1 text-sm text-slate-600">
              Close {price(last.close)} · strength <b className="text-blue-700">{ratio(last.ratio)}</b> · rule: {last.rule ?? "delta vs delta"}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="t">
                <thead>
                  <tr>
                    <th scope="col" className="w-[28%]">Candle</th>
                    <th scope="col" className="text-right">Buy vol</th>
                    <th scope="col" className="text-right">Sell vol</th>
                    <th scope="col" className="text-right">Delta vol</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row" className="!bg-white">Previous</th>
                    <td className="text-right">{vol(last.prev_buy)}</td>
                    <td className="text-right">{vol(last.prev_sell)}</td>
                    <td className="text-right font-bold text-orange-700">{signedVol(last.prev_delta)}</td>
                  </tr>
                  <tr>
                    <th scope="row" className="!bg-white">Signal candle</th>
                    <td className="text-right">{vol(last.buy)}</td>
                    <td className="text-right">{vol(last.sell)}</td>
                    <td className="text-right font-bold text-blue-700">{signedVol(last.delta)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
          <section className="card flex min-w-0 flex-[1_1_280px] flex-col gap-2 p-5 text-sm leading-relaxed">
            <h2 className="text-base font-semibold">Why it triggered</h2>
            <p>1. Previous candle delta was <b className="text-orange-700">{signedVol(last.prev_delta)}</b> (net selling).</p>
            <p>2. Signal candle delta was <b className="text-blue-700">{signedVol(last.delta)}</b> (net buying).</p>
            <p>3. That is <b>{ratio(last.ratio)}</b> the previous selling, above the rule.</p>
            <p className="mt-auto text-xs text-slate-600">ASX footprint buy/sell is estimated by TradingView from intrabar data, not exchange-reported aggressor trades.</p>
          </section>
        </div>
      ) : (
        <div className="card p-6 text-sm leading-relaxed text-slate-700">
          <p className="font-semibold text-slate-900">No delta reversal recorded for {sym} yet.</p>
          <p className="mt-1">
            To see live footprint numbers now, open the chart in TradingView with the &quot;EP Bullish Delta Reversal&quot; indicator added; its table shows the current and previous candle delta.
            Add the stock to the scan watchlist so future signals are recorded here.
          </p>
        </div>
      )}

      {perTf.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="border-b border-slate-200 p-4 text-base font-semibold">Latest signal on each timeframe</h2>
          <div className="overflow-x-auto">
            <table className="t min-w-[960px]">
              <thead>
                <tr>
                  <th scope="col">Timeframe</th>
                  <th scope="col">Candle (Sydney)</th>
                  <th scope="col" className="!bg-orange-50 text-right">Prev buy vol</th>
                  <th scope="col" className="!bg-orange-50 text-right">Prev sell vol</th>
                  <th scope="col" className="!bg-orange-50 text-right">Prev delta vol</th>
                  <th scope="col" className="!bg-blue-50 text-right">Buy vol</th>
                  <th scope="col" className="!bg-blue-50 text-right">Sell vol</th>
                  <th scope="col" className="!bg-blue-50 text-right">Delta vol</th>
                  <th scope="col" className="text-right">Strength</th>
                </tr>
              </thead>
              <tbody>
                {perTf.map(({ tf, signal: s }) => (
                  <tr key={tf}>
                    <th scope="row" className="!bg-white !text-sm !text-slate-900">{tfLabel(tf)}</th>
                    <td>{dateTime(s.bar_time)}</td>
                    <td className="bg-orange-50/40 text-right">{vol(s.prev_buy)}</td>
                    <td className="bg-orange-50/40 text-right">{vol(s.prev_sell)}</td>
                    <td className="bg-orange-50/40 text-right font-semibold text-orange-700">{signedVol(s.prev_delta)}</td>
                    <td className="bg-blue-50/40 text-right">{vol(s.buy)}</td>
                    <td className="bg-blue-50/40 text-right">{vol(s.sell)}</td>
                    <td className="bg-blue-50/40 text-right font-semibold text-blue-700">{signedVol(s.delta)}</td>
                    <td className="text-right font-semibold">{ratio(s.ratio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {signals.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="border-b border-slate-200 p-4 text-base font-semibold">All signals for {ticker}</h2>
          <div className="overflow-x-auto">
            <table className="t min-w-[720px]">
              <thead>
                <tr>
                  <th scope="col">Candle</th>
                  <th scope="col">Timeframe</th>
                  <th scope="col" className="text-right">Close</th>
                  <th scope="col" className="text-right">Prev delta</th>
                  <th scope="col" className="text-right">Delta</th>
                  <th scope="col" className="text-right">Strength</th>
                </tr>
              </thead>
              <tbody>
                {signals.map((s) => (
                  <tr key={s.id}>
                    <td>{dateTime(s.bar_time)}</td>
                    <td>{tfLabel(s.timeframe)}</td>
                    <td className="text-right">{price(s.close)}</td>
                    <td className="text-right text-orange-700">{signedVol(s.prev_delta)}</td>
                    <td className="text-right text-blue-700">{signedVol(s.delta)}</td>
                    <td className="text-right font-semibold">{ratio(s.ratio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
