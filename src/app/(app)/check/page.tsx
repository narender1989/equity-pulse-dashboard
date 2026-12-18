import StockView from "@/components/StockView";
import { cleanTicker } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CheckPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const sym = t ? cleanTicker(t) : null;
  return (
    <>
      <div>
        <h1 className="h1">Check a ticker</h1>
        <p className="mt-1 text-sm text-slate-600">Type any ticker (ASX by default, or EXCHANGE:TICKER) to see its delta reversal record, open its live chart, or add it to the scan.</p>
      </div>
      <form className="card flex flex-wrap items-end gap-3 p-4" action="/check">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Ticker
          <input name="t" defaultValue={t ?? ""} placeholder="BHP or ASX:BHP" required className="input w-56 uppercase" />
        </label>
        <button className="btn-primary">Check</button>
        {t && !sym && <p className="w-full text-sm text-red-700">That doesn&apos;t look like a ticker. Try BHP or ASX:BHP.</p>}
      </form>
      {sym && <StockView exchange={sym.exchange} ticker={sym.ticker} />}
    </>
  );
}
