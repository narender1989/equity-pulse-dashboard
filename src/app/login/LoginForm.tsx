"use client";

import { useActionState, useState } from "react";
import { signIn, sendReset } from "./actions";

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, undefined);
  const [resetState, resetAction, resetPending] = useActionState(sendReset, undefined);
  const [forgot, setForgot] = useState(false);

  if (forgot) {
    return (
      <form action={resetAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Email
          <input name="email" type="email" required autoComplete="email" className="input" />
        </label>
        {resetState?.error && <p className="text-sm text-red-700">{resetState.error}</p>}
        {resetState?.ok && <p className="text-sm text-green-700">{resetState.ok}</p>}
        <button className="btn-primary" disabled={resetPending}>{resetPending ? "Sending…" : "Send reset link"}</button>
        <button type="button" className="text-sm font-semibold text-blue-700" onClick={() => setForgot(false)}>Back to sign in</button>
      </form>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Email
        <input name="email" type="email" required autoComplete="email" className="input" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Password
        <input name="password" type="password" required autoComplete="current-password" className="input" />
      </label>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <button type="button" className="text-sm font-semibold text-blue-700" onClick={() => setForgot(true)}>Forgot password?</button>
    </form>
  );
}
