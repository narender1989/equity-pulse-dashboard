import { redirect } from "next/navigation";
import Nav from "@/components/Nav";
import { getUserAndProfile } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await getUserAndProfile();
  if (!user) redirect("/login");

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
        <div className="mx-auto flex max-w-7xl flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
