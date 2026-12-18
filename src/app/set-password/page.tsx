import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function setPassword(formData: FormData) {
  "use server";
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 10) redirect("/set-password?err=Use%20at%20least%2010%20characters.");
  if (password !== confirm) redirect("/set-password?err=The%20two%20passwords%20don%27t%20match.");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect("/set-password?err=" + encodeURIComponent(error.message));
  redirect("/signals");
}

export default async function SetPasswordPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  return (
    <main className="min-h-screen grid place-items-center bg-slate-100 px-4">
      <form action={setPassword} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm border border-slate-200 flex flex-col gap-4">
        <h1 className="font-display text-2xl font-bold">Set your password</h1>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          New password
          <input name="password" type="password" minLength={10} required autoComplete="new-password" className="input" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Confirm password
          <input name="confirm" type="password" minLength={10} required autoComplete="new-password" className="input" />
        </label>
        {err && <p className="text-sm text-red-700">{err}</p>}
        <button className="btn-primary">Save and continue</button>
      </form>
    </main>
  );
}
