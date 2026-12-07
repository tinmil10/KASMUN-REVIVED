import { ROLES, type Role } from "@/lib/forms";

/* Who on the board can see and do what.
 *
 * The board is departments, not one undifferentiated staff. The person running
 * media does not need an applicant's phone number from the delegate pile, and
 * an application carries allergies, accessibility needs and an emergency
 * contact — so "can see" is the question this file answers, not just "can
 * edit". A tier is therefore a set of application roles plus a handful of
 * powers over the site itself.
 *
 * Two tiers are not departments: secretariat runs the whole conference, and
 * super-admin runs the website. Everyone else sees their own department's
 * applications and nothing else.
 *
 * This is the only place the mapping lives. Pages read it to decide what to
 * render, actions read it to decide whether to run, and the actions are what
 * actually enforce it — a hidden button is a courtesy, not a permission. */

export const EB_TIERS = [
  "administration",
  "admin",
  "volunteers",
  "media",
  "finance",
  "secretariat",
  "super",
] as const;

export type EbTier = (typeof EB_TIERS)[number];

export type TierInfo = {
  label: string;
  /** What this tier is for, in the roster's own words. */
  blurb: string;
  /** Application roles this tier may see and decide on. */
  roles: readonly Role[];
  /** Fees, bank details and marking a payment as paid. */
  money: boolean;
  /** Conference details, application windows, the committee list. */
  conference: boolean;
  /** The board roster, the audit log, and the AI settings. */
  site: boolean;
};

export const TIER_INFO: Record<EbTier, TierInfo> = {
  administration: {
    label: "administration",
    blurb: "delegate and chair applications",
    roles: ["delegate", "chair"],
    money: false, conference: false, site: false,
  },
  admin: {
    label: "admins",
    blurb: "admin applications",
    roles: ["admin"],
    money: false, conference: false, site: false,
  },
  volunteers: {
    label: "volunteers",
    blurb: "volunteer applications",
    roles: ["volunteer"],
    money: false, conference: false, site: false,
  },
  media: {
    label: "media",
    blurb: "media applications",
    roles: ["media"],
    money: false, conference: false, site: false,
  },
  finance: {
    label: "finance & sponsorship",
    blurb: "f&b booths, and the money for every role",
    roles: ["booth"],
    // Finance is the one department that reaches past its own applications:
    // it is the department the fees belong to, so it marks payments paid for
    // everybody. It still only reads booth applications.
    money: true, conference: false, site: false,
  },
  secretariat: {
    label: "secretariat",
    blurb: "everything about the conference",
    roles: ROLES,
    money: true, conference: true, site: false,
  },
  super: {
    label: "super-admin",
    blurb: "everything, plus the board and the site itself",
    roles: ROLES,
    money: true, conference: true, site: true,
  },
};

/** The application roles a tier may see. */
export function rolesFor(tier: EbTier): readonly Role[] {
  return TIER_INFO[tier]?.roles ?? [];
}

export function canSeeRole(tier: EbTier, role: Role): boolean {
  return rolesFor(tier).includes(role);
}

export function canMoney(tier: EbTier): boolean {
  return Boolean(TIER_INFO[tier]?.money);
}

export function canConference(tier: EbTier): boolean {
  return Boolean(TIER_INFO[tier]?.conference);
}

export function canSite(tier: EbTier): boolean {
  return Boolean(TIER_INFO[tier]?.site);
}

/** True for a tier that is a department rather than the whole conference. */
export function isDepartment(tier: EbTier): boolean {
  return rolesFor(tier).length < ROLES.length;
}

/* An unknown tier — a row written before this file existed, or by hand — is
   read as the narrowest thing rather than the widest. Failing closed matters
   more here than being forgiving. */
export function asTier(value: string | null | undefined): EbTier {
  return (EB_TIERS as readonly string[]).includes(value ?? "") ? (value as EbTier) : "administration";
}
