import type { Role } from "@/lib/forms";

export type AppStatus = "submitted" | "under_review" | "accepted" | "rejected" | "waitlisted" | "withdrawn";
export type EbTier = "secretariat" | "super";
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
  /** The comeback vote runs on its own site. Empty falls back to /vote here. */
  voteUrl: string;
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
  currency: string;
  reference: string;
  qrPath: string;
  /** Per-role override of the account above, e.g. a separate delegate deposit. */
  accounts: Partial<Record<Role, BankAccount>>;
  /** Minor units (halalas). 0 means this role pays nothing. */
  fees: Record<Role, number>;
  feeNotes: Record<Role, string>;
  instructions: string;
};

export type AiSettings = {
  enabled: boolean;
  model: string;
  threshold: number;
  autoAcceptRoles: Role[];
  firstTimerFairness: boolean;
  weights: {
    motivation: number;
    committeeReasoning: number;
    situational: number;
    skills: number;
    experience: number;
  };
  showRationaleToApplicant: boolean;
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
  ai_score: number | null;
  ai_verdict: string | null;
  ai_rationale: string | null;
  ai_breakdown: Record<string, number> | null;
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

/* ---------------------------------------------------------- the vote ----- */

export type VoteSettings = {
  enabled: boolean;
  opensAt: string | null;
  closesAt: string | null;
  /** How many committees one person may pick. 1 makes it a single choice. */
  maxPicks: number;
  /** live: everyone sees the tally. after: only once voting closes. never: board only. */
  results: "live" | "after" | "never";
  question: string;
  /** Set once the board has copied the winners into the committee list. */
  promoted: boolean;
};

export type VoteOption = {
  id: string;
  acronym: string;
  name: string;
  blurb: string;
  icon: string;
  sort: number;
  active: boolean;
};

export type VoteResult = {
  option_id: string;
  acronym: string;
  name: string;
  blurb: string;
  icon: string;
  votes: number;
};
