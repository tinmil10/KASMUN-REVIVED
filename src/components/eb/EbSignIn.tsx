"use client";

import { useActionState } from "react";
import { signIn } from "@/app/eb/actions";

type Result = { error?: string; ok?: boolean };

/* A sign-in form and nothing else. There is no "choose a password" here and no
   way to make an account from this page: a board member's password is set by
   the super-admin, who passes it on themselves. */
export function EbSignIn() {
  const [state, action, pending] = useActionState<Result, FormData>(signIn, {});

  return (
    <form action={action} className="mt-8 flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="t-system text-sm">email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field t-keepcase" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="t-system text-sm">password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="field t-keepcase"
        />
      </div>

      {state.error && (
        <p className="t-system text-sm text-pink" role="alert">{state.error}</p>
      )}

      <button type="submit" className="btn btn-gold mt-2 self-start" disabled={pending}>
        {pending ? "checking…" : "sign in"}
      </button>

      <p className="t-system text-xs text-white/40">
        accounts are created by the board&rsquo;s admin. if you do not have a password, ask them for one —
        there is no sign-up.
      </p>
    </form>
  );
}
