import Link from "next/link";
import SignalsTable from "@/components/SignalsTable";
import { dateTime, ratio, tfLabel } from "@/lib/format";
import { getLatestSignals, getPitchIds, getTimeframes } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SignalsPage({ searchParams }: { searchParams: Promise<{ tf?: string }> }) {
  const { tf: tfParam } = await searchParams;
  const tfs = await getTimeframes();
  const tf = tfParam ?? tfs[0] ?? "1D";
  const [{ signals, latest }, pitchIds] = await Promise.all([getLatestSignals(tf), getPitchIds()]);
  const top = signals[0];

  const kpis = [
    { label: "Signals this session", value: String(signals.length), sub: tfLabel(tf) },
    { label: "Strongest", value: top ? `${top.ticker} ${ratio(top.ratio)}` : "–", sub: top ? "delta vs previous delta" : "no signals yet" },
    { label: "In pitch list", value: String(Object.keys(pitchIds).length), sub: "last 7 days" },
    { label: "Last candle", value: latest ? dateTime(latest).split(",")[0] : "–", sub: latest ? dateTime(latest) + " Sydney" : "waiting for first alert" },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1">Bullish delta reversals</h1>
          <p className="mt-1 text-sm text-slate-600">From TradingView Volume Footprint alerts. Strength = current delta ÷ |previous delta|.</p>
        </div>
        {tfs.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {tfs.map((t) => (
              <Link key={t} href={`/signals?tf=${encodeURIComponent(t)}`} className={`pill inline-flex items-center ${t === tf ? "pill-on" : "pill-off"}`}>
                {tfLabel(t)}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="card p-4">
            <div className="text-xs font-semibold text-slate-600">{k.label}</div>
            <div className="mt-1.5 font-display text-2xl font-bold">{k.value}</div>
            <div className="text-xs text-slate-600">{k.sub}</div>
          </div>
        ))}
      </div>

      <SignalsTable signals={signals} pitchIds={pitchIds} />
    </>
  );
}
