import type { Role } from "@/lib/forms";

export type AppStatus = "submitted" | "under_review" | "accepted" | "rejected" | "waitlisted" | "withdrawn";
// The tiers themselves live in access.ts, next to what each one may do.
import type { EbTier } from "@/lib/access";
export type { EbTier };
export type PayStatus = "due" | "submitted" | "paid" | "waived" | "refunded";

/** Whether a role's form is taking applications right now. */
export type WindowState = "open" | "soon" | "closing" | "closed";

export type Committee = {
  id: string;
  slug: string;
  name: string;
  blurb: string;
  seats: number | null;
  sort: number;
  active: boolean;
};

export type ConferenceSettings = {
  name: string;
  short: string;
  tagline: string;
  edition: string;
  dates: string;
  venue: string;
  city: string;
  contactEmail: string;
  instagram: string;
};

export type RoleWindow = { enabled: boolean; open: string | null; close: string | null };
export type WindowSettings = Record<Role, RoleWindow>;

export type BankAccount = {
  bank: string;
  holder: string;
  account: string;
  iban: string;
  swift: string;
};

export type PaymentSettings = BankAccount & {
  /** Off: nobody is charged for anything. Applications are taken, the portal
      shows no payment, and no payment row is opened on acceptance. Default,
      so a deployment that has never been configured asks nobody for money. */
  enabled: boolean;
  currency: string;
  reference: string;
  qrPath: string;
  /** Per-role override of the account above, e.g. a separate delegate deposit. */
  accounts: Partial<Record<Role, BankAccount>>;
  /** Minor units (halalas). 0 means the board has not priced this role yet. */
  fees: Record<Role, number>;
  /** Roles the board has declared free. Says "free" rather than "not priced". */
  freeRoles: Role[];
  feeNotes: Record<Role, string>;
  instructions: string;
};

export type CapacitySettings = Record<Role, number | null>;

export type UploadRef = {
  qid: string;
  path: string;
  name: string;
  type: string;
  size: number;
};

export type ApplicationRow = {
  id: string;
  role: Role;
  status: AppStatus;
  full_name: string;
  email: string;
  phone: string | null;
  school: string | null;
  answers: Record<string, string | string[]>;
  files: UploadRef[];
  committee_prefs: string[];
  locale: string;
  ai_model: string | null;
  ai_at: string | null;
  decided_by: string | null;
  decided_at: string | null;
  decision_note: string | null;
  committee_id: string | null;
  created_at: string;
  updated_at: string;
};

export type EbSession = { id: string; email: string; name: string; tier: EbTier };
export type PortalSession = { applicationId: string; role: Role; hint: string };
