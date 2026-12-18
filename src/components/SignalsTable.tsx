"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { type Signal, isTestSignal, price, ratio, signedVol, vol } from "@/lib/format";
import TestBadge from "./TestBadge";
import PitchButton from "./PitchButton";

export default function SignalsTable({ signals, pitchIds }: { signals: Signal[]; pitchIds: Record<string, number> }) {
  const [min, setMin] = useState(1.5);
  const [q, setQ] = useState("");

  const rows = useMemo(
    () =>
      signals
        .filter((s) => (s.ratio ?? 0) >= min && (!q || s.ticker.includes(q.trim().toUpperCase())))
        .sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0)),
    [signals, min, q],
  );

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-4">
        <span className="mr-1 text-sm font-semibold text-slate-700">Min strength</span>
        {[1.5, 2, 3].map((m) => (
          <button key={m} onClick={() => setMin(m)} className={`pill ${min === m ? "pill-on" : "pill-off"}`}>
            {m}x+
          </button>
        ))}
        <label className="ml-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
          Search
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. BHP" className="input !min-h-9 w-32" />
        </label>
        <span className="ml-auto text-sm text-slate-600">
          {rows.length} of {signals.length} shown
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="t min-w-[960px]">
          <thead>
            <tr>
              <th scope="col">Stock</th>
              <th scope="col" className="text-right">Close</th>
              <th scope="col" className="!bg-orange-50 text-right">Prev buy vol</th>
              <th scope="col" className="!bg-orange-50 text-right">Prev sell vol</th>
              <th scope="col" className="!bg-orange-50 text-right">Prev delta vol</th>
              <th scope="col" className="!bg-blue-50 text-right">Buy vol</th>
              <th scope="col" className="!bg-blue-50 text-right">Sell vol</th>
              <th scope="col" className="!bg-blue-50 text-right">Delta vol</th>
              <th scope="col">Strength</th>
              <th scope="col" className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const sym = `${s.exchange}:${s.ticker}`;
              return (
                <tr key={s.id}>
                  <td>
                    <Link href={`/stock/${encodeURIComponent(sym)}`} className="font-semibold text-blue-700 hover:underline">
                      {s.ticker}
                    </Link>
                    {isTestSignal(s) && <TestBadge />}
                    <div className="text-xs text-slate-500">{s.exchange}</div>
                  </td>
                  <td className="text-right">{price(s.close)}</td>
                  <td className="bg-orange-50/40 text-right">{vol(s.prev_buy)}</td>
                  <td className="bg-orange-50/40 text-right">{vol(s.prev_sell)}</td>
                  <td className="bg-orange-50/40 text-right font-semibold text-orange-700">{signedVol(s.prev_delta)}</td>
                  <td className="bg-blue-50/40 text-right">{vol(s.buy)}</td>
                  <td className="bg-blue-50/40 text-right">{vol(s.sell)}</td>
                  <td className="bg-blue-50/40 text-right font-semibold text-blue-700">{signedVol(s.delta)}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-20 overflow-hidden rounded bg-slate-200">
                        <div className="h-2 bg-blue-700" style={{ width: `${Math.min(100, ((s.ratio ?? 0) / 3) * 100)}%` }} />
                      </div>
                      <span className="font-semibold">{ratio(s.ratio)}</span>
                    </div>
                  </td>
                  <td>
                    <div className="flex justify-end">
                      <PitchButton symbol={sym} signalId={s.id} pitchId={pitchIds[sym]} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && (
        <p className="p-8 text-center text-sm text-slate-600">
          {signals.length === 0 ? "No real signals for this timeframe yet. New ones arrive from TradingView alerts after each candle closes; past ones can be loaded with Import history." : "No signals match these filters."}
        </p>
      )}
    </div>
  );
}
