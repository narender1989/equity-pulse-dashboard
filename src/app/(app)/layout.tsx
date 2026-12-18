import { redirect } from "next/navigation";
import Nav from "@/components/Nav";
import { getUserAndProfile } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile } = await getUserAndProfile();
  if (!user) redirect("/login");
  const { count: testCount } = await supabase
    .from("signals")
    .select("id", { count: "exact", head: true })
    .or("exchange.eq.TEST,rule.eq.TEST DATA");

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col gap-4 bg-[#0f1b2d] p-4 text-slate-200 md:w-60 md:shrink-0 md:p-5">
        <div className="px-2">
          <div className="font-display text-xl font-bold text-white">Equity Pulse</div>
          <div className="text-xs text-slate-400">Research desk</div>
        </div>
        <Nav isAdmin={profile?.role === "admin"} />
        <div className="mt-auto flex flex-col gap-2 border-t border-white/10 px-2 pt-4 text-xs">
          <span className="truncate text-slate-300" title={user.email ?? ""}>{user.email}</span>
          <span className="text-slate-400">{profile?.role === "admin" ? "Admin" : "Sales"}</span>
          <form action="/auth/signout" method="post">
            <button className="btn-secondary w-full !border-white/20 !bg-transparent !text-white hover:!bg-white/10">Log out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6">
          {(testCount ?? 0) > 0 && (
            <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              <b>Test data is loaded ({testCount} rows).</b> Rows marked TEST are made-up sample numbers, not real TradingView data.
              Remove them in Supabase SQL editor: <code className="rounded bg-white px-1">delete from signals where exchange = &apos;TEST&apos; or rule = &apos;TEST DATA&apos;;</code>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
