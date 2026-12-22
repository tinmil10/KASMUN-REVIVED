import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import { ROLES, type Role } from "@/lib/forms";
import type {
  CapacitySettings, ConferenceSettings, PaymentSettings,
  RoleWindow, WindowSettings, WindowState,
} from "@/lib/types";

/* Defaults matter: the board can empty any field from the panel, and a page
   that renders "undefined" because somebody cleared a value is worse than one
   that renders a blank. Every getter merges over these. */

const CONFERENCE: ConferenceSettings = {
  name: "KASMUN REVIVED", short: "KASMUN", tagline: "the committees come back",
  edition: "", dates: "", venue: "", city: "", contactEmail: "", instagram: "",
};

const WINDOW: RoleWindow = { enabled: true, open: null, close: null };

const emptyAccount = { bank: "", holder: "", account: "", iban: "", swift: "" };

const PAYMENT: PaymentSettings = {
  ...emptyAccount,
  enabled: false,
  currency: "SAR", reference: "", qrPath: "",
  accounts: {},
  fees: { delegate: 0, chair: 0, admin: 0, volunteer: 0, media: 0, booth: 0 },
  freeRoles: [],
  feeNotes: { delegate: "", chair: "", admin: "", volunteer: "", media: "", booth: "" },
  instructions: "",
};

/* Stored settings are cached per key and invalidated when the board saves, so
   a page that only needs the conference name stays prerenderable. The clock is
   the dynamic part, and it lives in windowState() alone. */
export async function raw(key: string): Promise<Record<string, unknown>> {
  "use cache";
  cacheTag(settingsTag(key));
  cacheLife({ stale: 60, revalidate: 30, expire: 3600 });
  if (!hasDb()) return {};
  const { data } = await db().from("settings").select("value").eq("key", key).maybeSingle();
  return (data?.value ?? {}) as Record<string, unknown>;
}

export const settingsTag = (key: string) => `settings:${key}`;

async function group<T>(key: string, fallback: T): Promise<T> {
  return { ...fallback, ...((await raw(key)) as Partial<T>) };
}

export const conference = () => group("conference", CONFERENCE);
export const payment = () => group("payment", PAYMENT);

export async function windows(): Promise<WindowSettings> {
  const stored = (await raw("windows")) as Partial<Record<Role, Partial<RoleWindow>>>;
  const out = {} as WindowSettings;
  for (const r of ROLES) out[r] = { ...WINDOW, ...(stored[r] ?? {}) };
  return out;
}

export async function capacity(): Promise<CapacitySettings> {
  const stored = (await raw("capacity")) as Partial<Record<Role, number | null>>;
  const out = {} as CapacitySettings;
  for (const r of ROLES) out[r] = stored[r] ?? null;
  return out;
}

export async function putSettings(key: string, value: unknown, by: string) {
  await db().from("settings").upsert({ key, value, updated_by: by, updated_at: new Date().toISOString() });
  revalidateTag(settingsTag(key), "max");
}

/* "closing" exists so the front page can say a form is about to shut without
   the board having to remember to flip a switch at midnight. */
export function windowState(w: RoleWindow, now = Date.now()): WindowState {
  if (!w.enabled) return "closed";
  const open = w.open ? Date.parse(w.open) : null;
  const close = w.close ? Date.parse(w.close) : null;
  if (open !== null && now < open) return "soon";
  if (close !== null && now >= close) return "closed";
  if (close !== null && close - now < 48 * 3600 * 1000) return "closing";
  return "open";
}

export function isAcceptingApplications(w: RoleWindow, now = Date.now()): boolean {
  const s = windowState(w, now);
  return s === "open" || s === "closing";
}

/** Minor units to a display string: 5000 -> "50 SAR".
    An amount of zero does not mean free — it means the board has not set it
    yet. The site says that rather than promising something it will have to
    take back. A role the board has actually declared free goes through
    priceLabel() below, which is the only thing that prints "free". */
export function money(minor: number | null | undefined, currency: string): string {
  if (!minor) return "fee to be confirmed";
  const major = minor / 100;
  const n = Number.isInteger(major) ? String(major) : major.toFixed(2);
  return `${n} ${currency}`;
}

/** A fee note with {fee} filled in.

    While a role has no price, money() reads "fee to be confirmed", and dropping
    that into a sentence written around an amount produced "a refundable fee to
    be confirmed insurance deposit confirms your seat". So an unpriced role has
    the placeholder taken out of the sentence entirely rather than substituted:
    "a refundable insurance deposit confirms your seat" is true either way. */
export function feeNote(template: string | undefined, minor: number | null | undefined, currency: string): string {
  const t = (template ?? "").trim();
  if (!t) return "";
  const filled = minor
    ? t.replaceAll("{fee}", money(minor, currency))
    : t.replace(/\s*\{fee\}\s*/g, " ");
  return filled.replace(/\s+/g, " ").replace(/\s+([.,;:!?])/g, "$1").trim();
}

/** Whether the board has said this role pays nothing. */
export function isFree(p: PaymentSettings, role: Role): boolean {
  return (p.freeRoles ?? []).includes(role);
}

/** What a role costs, in the three states it can be in.

    "free" is a promise, so it is only ever printed for a role the board has
    explicitly declared free — never inferred from an amount of zero, which is
    how a role nobody had priced yet ended up advertised as costing nothing. */
export function priceLabel(p: PaymentSettings, role: Role): string {
  /* Nothing is being charged, so no page quotes a price. Not "free" either:
     charging is off for now, which is not the same as a decision that this
     role will never cost anything. */
  if (!p.enabled) return "";
  if (isFree(p, role)) return "free";
  return money(p.fees?.[role] ?? 0, p.currency);
}

/** The account a given role pays into, falling back to the single fees account. */
export function accountFor(p: PaymentSettings, role: Role) {
  const override = p.accounts?.[role];
  const base = { bank: p.bank, holder: p.holder, account: p.account, iban: p.iban, swift: p.swift };
  if (!override) return base;
  // An override only wins field by field, so filling in one line in the panel
  // cannot silently blank the rest of an account.
  return {
    bank: override.bank || base.bank,
    holder: override.holder || base.holder,
    account: override.account || base.account,
    iban: override.iban || base.iban,
    swift: override.swift || base.swift,
  };
}

export function hasBankDetails(a: { bank: string; iban: string; account: string }): boolean {
  return Boolean(a.iban.trim() || a.account.trim());
}
