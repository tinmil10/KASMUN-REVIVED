"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ACCEPT_MIME, MAX_COMMITTEE_PICKS, MAX_FILES_PER_QUESTION, MAX_FILE_BYTES,
  isQuestion, isSection, type FormItem, type Question, type Role,
} from "@/lib/forms";
import { PixelIcon } from "@/components/brand/PixelIcon";
import type { Committee } from "@/lib/types";

/* The committees kept the icons they carried on the old ballot, so a delegate
   who voted recognises the same tiles on the form. A committee the board adds
   later simply gets the generic one. */
const COMMITTEE_ICONS: Record<string, string> = {
  who: "medic", ieic: "chip", es: "leaf", cj: "scales", imf: "coin", ra: "book",
  unsc: "shield", isf: "flag", unodc: "power", ara: "chat", ga: "mic",
  fac: "crown", unf: "building", syec: "committees", erc: "flame", cc: "podium",
};

type Uploaded = { qid: string; path: string; name: string; type: string; size: number };
type Answers = Record<string, string | string[]>;

/* A conference form is twenty-odd questions long and people fill it in on a
   phone, on school wifi. Losing it to a stray back button is the single most
   likely way to lose an applicant, so answers are mirrored to localStorage on
   every change and restored on load. Files are not: they live on the server
   once uploaded, and their references come back with the draft. */
const draftKey = (role: Role) => `kas_draft_${role}`;

export function ApplyForm({
  role, items, committees, bilingual,
}: {
  role: Role;
  items: FormItem[];
  committees: Committee[];
  bilingual: boolean;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>({});
  const [files, setFiles] = useState<Uploaded[]>([]);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [fatal, setFatal] = useState("");
  const restored = useRef(false);

  const questions = useMemo(() => items.filter(isQuestion), [items]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey(role));
      if (raw) {
        const d = JSON.parse(raw) as { answers?: Answers; files?: Uploaded[] };
        if (d.answers) setAnswers(d.answers);
        if (d.files) setFiles(d.files);
      }
    } catch {
      /* a corrupt draft is not worth an error message; start clean */
    }
    restored.current = true;
  }, [role]);

  useEffect(() => {
    if (!restored.current) return;
    try {
      localStorage.setItem(draftKey(role), JSON.stringify({ answers, files }));
    } catch {
      /* private mode or quota: the form still works, it just will not survive a reload */
    }
  }, [role, answers, files]);

  const set = useCallback((id: string, v: string | string[]) => {
    setAnswers((a) => ({ ...a, [id]: v }));
    setErrors((e) => (e[id] ? { ...e, [id]: "" } : e));
  }, []);

  const filesFor = useCallback((qid: string) => files.filter((f) => f.qid === qid), [files]);

  async function upload(q: Question, list: FileList) {
    const accept = ACCEPT_MIME[q.accept ?? "doc"];
    const existing = filesFor(q.id).length;
    const chosen = Array.from(list).slice(0, MAX_FILES_PER_QUESTION - existing);
    if (!chosen.length) return;

    setBusy((b) => ({ ...b, [q.id]: true }));
    setErrors((e) => ({ ...e, [q.id]: "" }));

    try {
      for (const file of chosen) {
        if (file.size > MAX_FILE_BYTES) {
          throw new Error(`${file.name} is over ${Math.round(MAX_FILE_BYTES / 1048576)} MB`);
        }
        if (file.type && !accept.includes(file.type)) {
          throw new Error(`${file.name} is not a ${q.accept === "image" ? "photo" : "PDF or photo"}`);
        }

        // The server names the file and signs a one-shot upload url, so a
        // browser can never choose a path or overwrite somebody else's upload.
        const ticket = await fetch("/api/upload", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ role, qid: q.id, name: file.name, type: file.type, size: file.size }),
        });
        if (!ticket.ok) throw new Error((await ticket.json().catch(() => ({}))).error || "upload refused");
        const { path, token, url } = await ticket.json();

        const put = await fetch(url, {
          method: "PUT",
          headers: { authorization: `Bearer ${token}`, "content-type": file.type || "application/octet-stream" },
          body: file,
        });
        if (!put.ok) throw new Error(`could not upload ${file.name}`);

        setFiles((f) => [...f, { qid: q.id, path, name: file.name, type: file.type, size: file.size }]);
      }
    } catch (err) {
      setErrors((e) => ({ ...e, [q.id]: err instanceof Error ? err.message : "upload failed" }));
    } finally {
      setBusy((b) => ({ ...b, [q.id]: false }));
    }
  }

  function removeFile(path: string) {
    setFiles((f) => f.filter((x) => x.path !== path));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    for (const q of questions) {
      if (!q.req) continue;
      if (q.type === "file") {
        if (!filesFor(q.id).length) next[q.id] = "this one is required";
      } else if (q.type === "committees") {
        const v = answers[q.id];
        // Only required where there is something to pick. An empty committee
        // list is the board's problem, not a wall in front of an applicant.
        if (committees.length && (!Array.isArray(v) || v.length === 0)) next[q.id] = "pick at least one";
      } else if (q.type === "checkbox") {
        if (answers[q.id] !== "yes") next[q.id] = "you have to agree to send the form";
      } else {
        const v = answers[q.id];
        if (typeof v !== "string" || !v.trim()) next[q.id] = "this one is required";
      }
    }
    const email = String(answers.email ?? "");
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) next.email = "that does not look like an email";

    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(`q-${first}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      document.getElementById(`i-${first}`)?.focus({ preventScroll: true });
    }
    return Object.keys(next).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setFatal("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role, answers, files }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "something went wrong");
      localStorage.removeItem(draftKey(role));
      // An application accepted on the spot is already signed in to its own
      // portal, so send them straight to the allocation and payment screen
      // rather than to a "wait for an email" page that would be wrong.
      router.push(body.accepted ? "/portal?welcome=1" : `/apply/${role}/sent`);
    } catch (err) {
      setFatal(err instanceof Error ? err.message : "something went wrong");
      setSubmitting(false);
    }
  }

  let sectionNo = 0;

  return (
    <form onSubmit={submit} noValidate className="mt-10 flex flex-col gap-8">
      {items.map((item, i) => {
        if (isSection(item)) {
          sectionNo += 1;
          return (
            <div key={`s-${i}`} className="mt-4 first:mt-0">
              <div className="flex items-baseline gap-3">
                <span className="t-label text-[11px] text-gold">{String(sectionNo).padStart(2, "0")}</span>
                <h2 className="t-label text-[13px]">{item.sec}</h2>
              </div>
              {bilingual && item.secAr && (
                <p className="t-system mt-1 text-sm text-lilac" dir="rtl">{item.secAr}</p>
              )}
              {item.note && <p className="t-system mt-3 max-w-2xl text-sm text-white/70">{item.note}</p>}
              {bilingual && item.noteAr && (
                <p className="t-system mt-2 max-w-2xl text-sm text-white/70" dir="rtl">{item.noteAr}</p>
              )}
              <div className="mt-3 h-px w-full bg-lilac/20" />
            </div>
          );
        }

        const q = item;
        const err = errors[q.id];
        const inputId = `i-${q.id}`;

        return (
          <div key={q.id} id={`q-${q.id}`} className="flex flex-col gap-2">
            {q.type !== "checkbox" && (
              <label htmlFor={inputId} className="t-system text-sm leading-relaxed text-white">
                {q.q}
                {q.req && <span className="ml-1 text-pink" aria-hidden="true">*</span>}
                {!q.req && <span className="ml-2 text-xs text-white/40">optional</span>}
              </label>
            )}
            {bilingual && q.qAr && (
              <p className="t-system text-sm text-lilac" dir="rtl">{q.qAr}</p>
            )}
            {q.hint && <p className="t-system text-xs text-white/45">{q.hint}</p>}

            {q.type === "textarea" && (
              <textarea
                id={inputId}
                rows={4}
                className="field t-keepcase"
                value={String(answers[q.id] ?? "")}
                onChange={(e) => set(q.id, e.target.value)}
                aria-invalid={Boolean(err)}
                aria-describedby={err ? `e-${q.id}` : undefined}
              />
            )}

            {q.type === "text" && (
              <input
                id={inputId}
                type={q.id === "email" ? "email" : q.id === "phone" ? "tel" : "text"}
                autoComplete={q.id === "email" ? "email" : q.id === "name" ? "name" : "off"}
                className="field t-keepcase"
                value={String(answers[q.id] ?? "")}
                onChange={(e) => set(q.id, e.target.value)}
                aria-invalid={Boolean(err)}
                aria-describedby={err ? `e-${q.id}` : undefined}
              />
            )}

            {q.type === "select" && (
              <select
                id={inputId}
                className="field t-keepcase"
                value={String(answers[q.id] ?? "")}
                onChange={(e) => set(q.id, e.target.value)}
                aria-invalid={Boolean(err)}
                aria-describedby={err ? `e-${q.id}` : undefined}
              >
                <option value="">choose…</option>
                {(q.options ?? []).map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            )}

            {q.type === "committees" && (
              <CommitteePicker
                id={inputId}
                committees={committees}
                max={q.max ?? MAX_COMMITTEE_PICKS}
                value={Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : []}
                onChange={(v) => set(q.id, v)}
              />
            )}

            {/* Not a <label> around the whole sentence: the sentence contains a
                link, and a link inside a label toggles the box on the way to
                the page you were trying to read. The box is its own target and
                the sentence is attached to it by aria instead. */}
            {q.type === "checkbox" && (
              <div className="flex items-start gap-3">
                <input
                  id={inputId}
                  type="checkbox"
                  checked={answers[q.id] === "yes"}
                  onChange={(e) => set(q.id, e.target.checked ? "yes" : "")}
                  aria-invalid={Boolean(err)}
                  aria-label={q.q.replace("{link}", q.link?.text ?? "terms and conditions")}
                  aria-describedby={err ? `e-${q.id} t-${q.id}` : `t-${q.id}`}
                  className="tickbox"
                />
                <p id={`t-${q.id}`} className="t-system t-keepcase text-sm leading-relaxed text-white/80">
                  {renderWithLink(q)}
                </p>
              </div>
            )}

            {q.type === "file" && (
              <FileField
                id={inputId}
                q={q}
                files={filesFor(q.id)}
                busy={Boolean(busy[q.id])}
                onPick={(list) => upload(q, list)}
                onRemove={removeFile}
              />
            )}

            {err && (
              <p id={`e-${q.id}`} className="t-system text-xs text-pink" role="alert">{err}</p>
            )}
          </div>
        );
      })}

      {fatal && (
        <p className="panel t-system border-pink/60 p-4 text-sm text-pink" role="alert">{fatal}</p>
      )}

      <div className="sticky bottom-0 -mx-5 mt-4 border-t border-lilac/20 bg-reboot/95 px-5 py-4 backdrop-blur [padding-bottom:calc(1rem+env(safe-area-inset-bottom))] sm:-mx-10 sm:px-10">
        <div className="mx-auto flex max-w-3xl flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p className="t-system text-center text-xs text-white/45 sm:text-left">
            saved on this device as you type
          </p>
          <button type="submit" className="btn btn-gold w-full justify-center sm:w-auto" disabled={submitting}>
            {submitting ? "sending…" : "send application"}
          </button>
        </div>
      </div>
    </form>
  );
}

/* The label can carry one link — the code of conduct — written as {link} in
   the question so the wording and the destination stay in forms.ts together. */
function renderWithLink(q: Question) {
  if (!q.link || !q.q.includes("{link}")) return q.q;
  const [before, after] = q.q.split("{link}");
  return (
    <>
      {before}
      <Link
        href={q.link.href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-gold underline decoration-gold/50 underline-offset-2"
      >
        {q.link.text}
      </Link>
      {after}
    </>
  );
}

/* Picking committees happens here now rather than on a ballot of its own, so
   this is the one place a delegate says what they want to sit on. Tiles, not a
   multi-select: it is filled in on a phone, and sixteen options in a native
   list box is unusable with a thumb. */
function CommitteePicker({
  id, committees, value, max, onChange,
}: {
  id: string;
  committees: Committee[];
  value: string[];
  max: number;
  onChange: (v: string[]) => void;
}) {
  if (!committees.length) {
    return (
      <p id={id} tabIndex={-1} className="panel t-system p-4 text-sm text-white/60">
        the committee list is not published yet — leave this and the board will take your other answers into
        account when allocating.
      </p>
    );
  }

  const full = value.length >= max;

  function toggle(slug: string) {
    if (value.includes(slug)) {
      onChange(value.filter((s) => s !== slug));
      return;
    }
    // Silently dropping a tap at the limit reads as a broken button, so the
    // tile is disabled and the counter says why before anyone taps it.
    if (full) return;
    onChange([...value, slug]);
  }

  return (
    <div id={id} tabIndex={-1} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="t-label text-[11px] text-gold">
          {value.length} of {max} picked
        </p>
        {value.length > 0 && (
          <button type="button" onClick={() => onChange([])} className="t-label text-[10px] text-white/45 underline">
            clear
          </button>
        )}
      </div>

      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {committees.map((c) => {
          const on = value.includes(c.slug);
          const blocked = !on && full;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => toggle(c.slug)}
                aria-pressed={on}
                disabled={blocked}
                title={c.blurb || undefined}
                className={`option option-tile ${on ? "is-on" : ""} ${blocked ? "is-blocked" : ""}`}
              >
                <span className="option-glow" aria-hidden="true" />
                <span className="flex items-start justify-between gap-2">
                  <PixelIcon name={COMMITTEE_ICONS[c.slug] ?? "committees"} size={22} className="shrink-0" />
                  <span className="check check-sm" aria-hidden="true">{on ? "✓" : ""}</span>
                </span>
                <span className="t-display mt-2 block text-left leading-none" style={{ fontSize: "clamp(18px,5vw,24px)" }}>
                  {c.name}
                </span>
                {c.blurb && (
                  <span className="t-system t-keepcase mt-1 block text-left text-[11px] leading-snug text-white/55">
                    {c.blurb}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {full && (
        <p className="t-system text-xs text-white/45">
          that is {max} — unpick one to swap it for another.
        </p>
      )}
    </div>
  );
}

function FileField({
  id, q, files, busy, onPick, onRemove,
}: {
  id: string;
  q: Question;
  files: Uploaded[];
  busy: boolean;
  onPick: (l: FileList) => void;
  onRemove: (path: string) => void;
}) {
  const full = files.length >= MAX_FILES_PER_QUESTION;
  return (
    <div className="flex flex-col gap-2">
      <input
        id={id}
        type="file"
        multiple
        disabled={busy || full}
        accept={ACCEPT_MIME[q.accept ?? "doc"].join(",")}
        onChange={(e) => {
          if (e.target.files?.length) onPick(e.target.files);
          e.target.value = "";
        }}
        className="field t-keepcase file:mr-3 file:rounded file:border-0 file:bg-gold file:px-3 file:py-1 file:text-midnight"
      />
      {busy && <p className="t-system text-xs text-gold">uploading…</p>}
      {files.length > 0 && (
        <ul className="flex flex-col gap-1">
          {files.map((f) => (
            <li key={f.path} className="t-system flex items-center justify-between gap-3 text-xs text-white/70">
              <span className="truncate">{f.name}</span>
              <button type="button" onClick={() => onRemove(f.path)} className="t-label text-[10px] text-pink">
                remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
