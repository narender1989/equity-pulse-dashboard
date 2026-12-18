import Link from "next/link";
import { type MatrixRow, tfLabel, tfShort } from "@/lib/timeframes";
import { ratio, signedVol, vol } from "@/lib/format";
import PitchButton from "./PitchButton";
import TestBadge from "./TestBadge";

export default function TimeframeMatrix({ rows, tfs, pitchIds }: { rows: MatrixRow[]; tfs: string[]; pitchIds: Record<string, number> }) {
  if (rows.length === 0) {
    return (
      <div className="card p-8 text-center text-sm text-slate-600">
        No real signals yet. New signals arrive from TradingView alerts after each candle closes (ASX hours). To see past signals now, an admin can load them from a TradingView chart export under Import history.
      </div>
    );
  }
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-slate-200 p-4 text-sm text-slate-600">
        Each cell shows the signal strength on that timeframe. Stocks firing on more timeframes at once are listed first. Hover a cell for its volumes.
      </div>
      <div className="overflow-x-auto">
        <table className="t" style={{ minWidth: 420 + tfs.length * 90 }}>
          <thead>
            <tr>
              <th scope="col">Stock</th>
              {tfs.map((tf) => (
                <th key={tf} scope="col" className="text-center" title={tfLabel(tf)}>
                  {tfShort(tf)}
                </th>
              ))}
              <th scope="col" className="text-center">Timeframes</th>
              <th scope="col" className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const sym = `${r.exchange}:${r.ticker}`;
              return (
                <tr key={sym}>
                  <td>
                    <Link href={`/stock/${encodeURIComponent(sym)}`} className="font-semibold text-blue-700 hover:underline">
                      {r.ticker}
                    </Link>
                    {r.exchange === "TEST" && <TestBadge />}
                    <div className="text-xs text-slate-500">{r.exchange}</div>
                  </td>
                  {tfs.map((tf) => {
                    const s = r.cells[tf];
                    return (
                      <td key={tf} className="text-center">
                        {s ? (
                          <span
                            className={`inline-flex min-w-14 justify-center rounded-md px-2 py-1 text-xs font-bold ${(s.ratio ?? 0) >= 3 ? "bg-blue-700 text-white" : (s.ratio ?? 0) >= 2 ? "bg-blue-200 text-blue-900" : "bg-blue-50 text-blue-800"}`}
                            title={`${tfLabel(tf)}: prev buy ${vol(s.prev_buy)}, prev sell ${vol(s.prev_sell)}, prev delta ${signedVol(s.prev_delta)} | buy ${vol(s.buy)}, sell ${vol(s.sell)}, delta ${signedVol(s.delta)}`}
                          >
                            {ratio(s.ratio)}
                          </span>
                        ) : (
                          <span className="text-slate-300" aria-label="no signal">·</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="text-center font-semibold">
                    {r.count} of {tfs.length}
                  </td>
                  <td>
                    <div className="flex justify-end">
                      <PitchButton symbol={sym} pitchId={pitchIds[sym]} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
