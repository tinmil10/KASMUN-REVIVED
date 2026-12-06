"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CodeSignIn() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/portal/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "could not sign you in");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "could not sign you in");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-3" noValidate>
      <label htmlFor="code" className="t-system text-sm">
        your reference code
      </label>
      <input
        id="code"
        name="code"
        className="field t-keepcase font-mono text-lg tracking-[0.25em]"
        placeholder="KAS-DEL-7F3K2"
        autoComplete="one-time-code"
        autoCapitalize="characters"
        spellCheck={false}
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          setError("");
        }}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "code-error" : "code-hint"}
      />
      <p id="code-hint" className="t-system text-xs text-white/45">
        dashes and capitals do not matter.
      </p>
      {error && (
        <p id="code-error" role="alert" className="t-system text-sm text-pink">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-gold mt-2 self-start" disabled={busy || code.trim().length < 4}>
        {busy ? "checking…" : "sign in"}
      </button>
    </form>
  );
}
