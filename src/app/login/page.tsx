import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; msg?: string }> }) {
  const { next, msg } = await searchParams;
  return (
    <main className="min-h-screen grid place-items-center bg-slate-100 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm border border-slate-200">
        <h1 className="font-display text-2xl font-bold text-slate-900">Equity Pulse</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">Research desk sign in. Accounts are created by an admin.</p>
        {msg && <p className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">{msg}</p>}
        <LoginForm next={next ?? "/signals"} />
      </div>
    </main>
  );
}
