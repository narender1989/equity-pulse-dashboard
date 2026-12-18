import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getUserAndProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseTradingViewCsv, symbolFromFilename } from "@/lib/csvImport";
import { cleanTicker } from "@/lib/format";
import { TIMEFRAMES, normalizeTf } from "@/lib/timeframes";

export const dynamic = "force-dynamic";
const MAX_BYTES = 8 * 1024 * 1024;

async function requireAdmin() {
  const { user, profile } = await getUserAndProfile();
  if (!user || profile?.role !== "admin") redirect("/signals");
}

async function importCsv(formData: FormData) {
  "use server";
  await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) redirect("/import?err=" + encodeURIComponent("Choose a CSV file."));
  if (file.size > MAX_BYTES) redirect("/import?err=" + encodeURIComponent("File is larger than 8 MB."));

  const fromName = symbolFromFilename(file.name);
  const symInput = String(formData.get("symbol") ?? "").trim();
  const tfInput = String(formData.get("tf") ?? "").trim();
  const sym = symInput ? cleanTicker(symInput) : fromName ? { exchange: fromName.exchange, ticker: fromName.ticker } : null;
  const tf = tfInput ? normalizeTf(tfInput) : fromName?.tf;
  if (!sym || !tf) {
    redirect("/import?err=" + encodeURIComponent("Couldn't tell the stock or timeframe from the file name. Fill in both fields."));
  }

  const result = parseTradingViewCsv(await file.text(), { exchange: sym.exchange, ticker: sym.ticker, tf });
  if (!result.ok) redirect("/import?err=" + encodeURIComponent(result.error));

  if (result.rows.length) {
    const { error } = await createAdminClient()
      .from("signals")
      .upsert(result.rows, { onConflict: "exchange,ticker,timeframe,bar_time" });
    if (error) redirect("/import?err=" + encodeURIComponent("Database error: " + error.message));
  }
  revalidatePath("/", "layout");
  const msg = `${sym.exchange}:${sym.ticker} ${tf}: read ${result.candles} candles (${result.candlesWithFootprint} with footprint data), saved ${result.rows.length} signal${result.rows.length === 1 ? "" : "s"}.`;
  redirect(`/import?ok=${encodeURIComponent(msg)}&sym=${encodeURIComponent(sym.exchange + ":" + sym.ticker)}`);
}

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; sym?: string }> }) {
  await requireAdmin();
  const { ok, err, sym } = await searchParams;
  return (
    <>
      <div>
        <h1 className="h1">Import history from TradingView</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Alerts only send new signals. To load real past signals, export the chart from TradingView with the EP indicator on it and upload the file here. Only candles the indicator flagged are saved, with their real footprint numbers.
        </p>
      </div>

      <ol className="card list-decimal space-y-1.5 p-5 pl-10 text-sm leading-relaxed">
        <li>Open the stock in TradingView on the timeframe you want (for example ASX:NST, Weekly).</li>
        <li>Make sure the <b>EP Bullish Delta Reversal (Footprint)</b> indicator is on the chart.</li>
        <li>Scroll the chart back as far as you want history (footprint data may be missing on very old candles).</li>
        <li>Chart menu (next to the layout name) &gt; <b>Export chart data…</b> &gt; Time format: ISO or UNIX &gt; Export.</li>
        <li>Upload the downloaded file below. Stock and timeframe are read from the file name.</li>
      </ol>

      <form action={importCsv} className="card flex flex-wrap items-end gap-3 p-4">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          TradingView CSV
          <input name="file" type="file" accept=".csv,text/csv" required className="text-sm file:mr-3 file:min-h-10 file:rounded-lg file:border file:border-slate-300 file:bg-white file:px-3 file:font-semibold" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Stock (optional)
          <input name="symbol" placeholder="from file name" className="input w-40 uppercase" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Timeframe (optional)
          <select name="tf" defaultValue="" className="input">
            <option value="">From file name</option>
            {TIMEFRAMES.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
        </label>
        <button className="btn-primary">Import</button>
      </form>

      {ok && (
        <div role="status" className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-900">
          {ok}{" "}
          {sym && (
            <Link className="font-semibold underline" href={`/stock/${encodeURIComponent(sym)}`}>
              Open stock page
            </Link>
          )}
        </div>
      )}
      {err && <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">{err}</div>}
    </>
  );
}
