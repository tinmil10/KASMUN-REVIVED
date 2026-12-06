"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ACCEPT_MIME, MAX_FILE_BYTES } from "@/lib/forms";

export function ReceiptUpload({ disabled, replacing }: { disabled: boolean; replacing: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function send(file: File) {
    setBusy(true);
    setError("");
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error(`that file is over ${Math.round(MAX_FILE_BYTES / 1048576)} MB`);

      const ticket = await fetch("/api/portal/receipt", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ step: "start", name: file.name, type: file.type, size: file.size }),
      });
      if (!ticket.ok) throw new Error((await ticket.json().catch(() => ({}))).error || "upload refused");
      const { path, token, url } = await ticket.json();

      const put = await fetch(url, {
        method: "PUT",
        headers: { authorization: `Bearer ${token}`, "content-type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!put.ok) throw new Error("the upload did not finish");

      const confirm = await fetch("/api/portal/receipt", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ step: "done", path, name: file.name }),
      });
      if (!confirm.ok) throw new Error((await confirm.json().catch(() => ({}))).error || "could not record it");

      setDone(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "upload failed");
    } finally {
      setBusy(false);
    }
  }

  if (disabled) {
    return (
      <p className="t-system text-xs text-white/40">
        upload opens once the transfer details are published.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        type="file"
        disabled={busy}
        accept={ACCEPT_MIME.doc.join(",")}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void send(f);
        }}
        className="field t-keepcase file:mr-3 file:rounded file:border-0 file:bg-gold file:px-3 file:py-1 file:text-midnight"
        aria-label={replacing ? "replace your receipt" : "upload your receipt"}
      />
      {busy && <p className="t-system text-xs text-gold">uploading…</p>}
      {done && !busy && <p className="t-system text-xs text-green">received — the board will confirm it.</p>}
      {error && <p className="t-system text-xs text-pink" role="alert">{error}</p>}
    </div>
  );
}
