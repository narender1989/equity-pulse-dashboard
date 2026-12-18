import Link from "next/link";
import SignalsTable from "@/components/SignalsTable";
import TimeframeMatrix from "@/components/TimeframeMatrix";
import { dateTime, ratio } from "@/lib/format";
import { getCurrentSignals, getPitchIds } from "@/lib/queries";
import { TIMEFRAMES, buildMatrix, normalizeTf, tfLabel } from "@/lib/timeframes";

export const dynamic = "force-dynamic";

export default async function SignalsPage({ searchParams }: { searchParams: Promise<{ tf?: string }> }) {
  const { tf: tfParam } = await searchParams;
  const [current, pitchIds] = await Promise.all([getCurrentSignals(), getPitchIds()]);
  const view = !tfParam || tfParam === "all" ? "all" : normalizeTf(tfParam);

  const activeTfs = [...current.keys()];
  const matrix = buildMatrix(current);
  const list = view === "all" ? [] : current.get(view) ?? [];
  const all = [...current.values()].flat();
  const top = (view === "all" ? all : list).slice().sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0))[0];
  const latest = (view === "all" ? all : list).map((s) => s.bar_time).sort().at(-1);
  const multi = matrix.filter((r) => r.count >= 2).length;

  const tabs = [
    { id: "all", label: "All timeframes", count: matrix.length },
    ...TIMEFRAMES.map((t) => ({ id: t.id, label: t.label, count: current.get(t.id)?.length ?? 0 })),
    ...activeTfs.filter((tf) => !TIMEFRAMES.some((t) => t.id === tf)).map((tf) => ({ id: tf, label: tfLabel(tf), count: current.get(tf)!.length })),
  ];

  const kpis =
    view === "all"
      ? [
          { label: "Stocks with a signal", value: String(matrix.length), sub: `across ${activeTfs.length} timeframe${activeTfs.length === 1 ? "" : "s"}` },
          { label: "On 2+ timeframes", value: String(multi), sub: "strongest agreement" },
          { label: "Strongest", value: top ? `${top.ticker} ${ratio(top.ratio)}` : "–", sub: top ? tfLabel(top.timeframe) : "no signals yet" },
          { label: "In pitch list", value: String(Object.keys(pitchIds).length), sub: "last 7 days" },
        ]
      : [
          { label: "Signals now", value: String(list.length), sub: tfLabel(view) },
          { label: "Strongest", value: top ? `${top.ticker} ${ratio(top.ratio)}` : "–", sub: top ? "delta vs previous delta" : "no signals yet" },
          { label: "In pitch list", value: String(Object.keys(pitchIds).length), sub: "last 7 days" },
          { label: "Latest candle", value: latest ? dateTime(latest).split(",")[0] : "–", sub: latest ? dateTime(latest) + " Sydney" : "waiting for alerts" },
        ];

  return (
    <>
      <div>
        <h1 className="h1">Bullish delta reversals</h1>
        <p className="mt-1 text-sm text-slate-600">From TradingView Volume Footprint alerts. Strength = current delta ÷ |previous delta|.</p>
      </div>

      <nav aria-label="Timeframe" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/signals?tf=${encodeURIComponent(t.id)}`}
            aria-current={view === t.id ? "page" : undefined}
            className={`pill inline-flex items-center gap-2 ${view === t.id ? "pill-on" : "pill-off"} ${t.count === 0 && view !== t.id ? "opacity-60" : ""}`}
          >
            {t.label}
            <span className={`rounded-full px-1.5 text-xs ${view === t.id ? "bg-white/20" : "bg-slate-100"}`}>{t.count}</span>
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="card p-4">
            <div className="text-xs font-semibold text-slate-600">{k.label}</div>
            <div className="mt-1.5 font-display text-2xl font-bold">{k.value}</div>
            <div className="text-xs text-slate-600">{k.sub}</div>
          </div>
        ))}
      </div>

      {view === "all" ? (
        <TimeframeMatrix rows={matrix} tfs={activeTfs} pitchIds={pitchIds} />
      ) : (
        <SignalsTable signals={list} pitchIds={pitchIds} />
      )}
    </>
  );
}
