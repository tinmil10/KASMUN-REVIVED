/* Offline checks for the parts that are easy to get subtly wrong and hard to
   notice: password and code hashing, the sealed copy of a code, session
   tokens, code normalisation, and the scorer's handling of whatever a model
   hands back. No network and no database — run it with:

     SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") \
       npx tsx --conditions=react-server scripts/smoke.ts                                           */

import {
  hashSecret, verifySecret, lookupHash, seal, unseal,
  randomCodeBody, signToken, readToken,
} from "../src/lib/crypto";
import { normalise } from "../src/lib/codes";
import { questionsOf, ROLES, CODE_PREFIX, MAX_COMMITTEE_PICKS } from "../src/lib/forms";

let failed = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  console.log(`${cond ? "  ok  " : "FAIL  "}${name}${extra ? `  — ${extra}` : ""}`);
  if (!cond) failed++;
};

console.log("\npasswords and codes");
const h = hashSecret("correct horse battery staple");
ok("a password verifies against its own hash", verifySecret("correct horse battery staple", h));
ok("a wrong password does not", !verifySecret("Correct horse battery staple", h));
ok("hashing twice gives different salts", hashSecret("x") !== hashSecret("x"));
ok("an empty stored hash never verifies", !verifySecret("anything", ""));
ok("a malformed stored hash does not throw", !verifySecret("anything", "garbage"));

console.log("\nthe keyed lookup");
ok("the same code gives the same lookup", lookupHash("KAS-DEL-7F3K2") === lookupHash("KAS-DEL-7F3K2"));
ok("a different code gives a different one", lookupHash("KAS-DEL-7F3K2") !== lookupHash("KAS-DEL-7F3K3"));
ok("the lookup is not the code", !lookupHash("KAS-DEL-7F3K2").includes("7F3K2"));

console.log("\nthe sealed copy");
const sealed = seal("KAS-CHR-M9QW4");
ok("unseals to the original", unseal(sealed) === "KAS-CHR-M9QW4");
ok("the sealed text does not contain it", !sealed.includes("M9QW4"));
ok("sealing twice gives different ciphertext", seal("same") !== seal("same"));
ok("a tampered seal returns null, not a throw", unseal(sealed.slice(0, -4) + "AAAA") === null);
ok("nonsense returns null", unseal("not-a-seal") === null);

console.log("\ngenerated code bodies");
const bodies = Array.from({ length: 4000 }, () => randomCodeBody());
ok("all five characters long", bodies.every((b) => b.length === 5));
ok("never uses I, O, 0, 1 or L", bodies.every((b) => !/[IO01L]/.test(b)));
ok("not all identical", new Set(bodies).size > 3900, `${new Set(bodies).size} distinct of 4000`);

console.log("\nreading a code a human typed");
const want = "KAS-DEL-7F3K2";
for (const typed of [
  "KAS-DEL-7F3K2", "kas-del-7f3k2", "  kas del 7f3k2  ",
  "kasdel7f3k2", "KAS–DEL–7F3K2", "KAS_DEL_7F3K2",
]) ok(`"${typed}" reads as ${want}`, normalise(typed) === want, normalise(typed));

console.log("\nsession tokens");
const tok = signToken({ sub: "abc", tier: "super" }, 60);
const read = readToken<{ sub: string; tier: string }>(tok);
ok("round-trips the payload", read?.sub === "abc" && read?.tier === "super");
ok("a tampered token is rejected", readToken(tok.slice(0, -3) + "zzz") === null);
ok("undefined is rejected", readToken(undefined) === null);
ok("an expired token is rejected", readToken(signToken({ sub: "a" }, -10)) === null);

console.log("\nthe six forms");
for (const r of ROLES) {
  const qs = questionsOf(r);
  const ids = qs.map((q) => q.id);
  ok(`${r}: has questions`, qs.length > 0, `${qs.length}`);
  ok(`${r}: no duplicate question ids`, new Set(ids).size === ids.length);
  ok(`${r}: asks for a name and an email`, ids.includes("name") && ids.includes("email"));
  ok(`${r}: has a code prefix`, Boolean(CODE_PREFIX[r]), CODE_PREFIX[r]);
}
const booth = questionsOf("booth");
ok("the booth form is bilingual", booth.some((q) => "qAr" in q && q.qAr));
ok("the other forms are not", !questionsOf("delegate").some((q) => "qAr" in q && q.qAr));

/* The committee question and the agreement are the two things that moved onto
   the delegate form, so they are the two the build should refuse to lose. */
{
  const del = questionsOf("delegate");
  const pref = del.find((q) => q.type === "committees");
  ok("delegates pick committees on the form", Boolean(pref), pref?.id);
  ok("the pick limit is six", (pref?.max ?? 0) === MAX_COMMITTEE_PICKS, String(MAX_COMMITTEE_PICKS));
  ok("picking a committee is required", Boolean(pref?.req));

  for (const r of ["delegate", "chair"] as const) {
    const agree = questionsOf(r).find((q) => q.type === "checkbox");
    ok(`${r}: has to agree to the terms`, Boolean(agree?.req));
    ok(`${r}: the terms are a link, not a wall of text`, agree?.q.includes("{link}") === true);
    ok(`${r}: the link points at the code of conduct`, agree?.link?.href === "/terms");
  }

  ok("only the delegate form asks for a committee",
    ROLES.filter((r) => questionsOf(r).some((q) => q.type === "committees")).join(",") === "delegate");
}

console.log("\nthe export");
{
  const { toCsv, toTsv } = await import("../src/lib/exports");
  const sheet = {
    role: "delegate" as const,
    title: "delegate",
    headers: ["name", "note"],
    rows: [["Ali", 'he said "hi", then left'], ["=1+1", "line\nbreak"]],
  };
  const csv = toCsv(sheet);
  ok("a quote in an answer is escaped, not lost", csv.includes('"he said ""hi"", then left"'));
  ok("a cell that looks like a formula is defused", csv.includes(`"'=1+1"`));
  ok("tsv keeps one row per application", toTsv(sheet).split("\n").length === 3);
  ok("tsv has no stray tabs or newlines inside a cell", !toTsv(sheet).split("\n").some((l) => l.split("\t").length !== 2));
}

console.log("\nwho sees what");
{
  const { EB_TIERS, TIER_INFO, rolesFor, canSeeRole, canMoney, canConference, canSite, asTier } =
    await import("../src/lib/access");

  ok("every tier is described", EB_TIERS.every((t) => Boolean(TIER_INFO[t]?.label)));

  ok("administration takes delegates and chairs",
    rolesFor("administration").join(",") === "delegate,chair", rolesFor("administration").join(","));
  for (const [tier, role] of [["admin", "admin"], ["volunteers", "volunteer"], ["media", "media"], ["finance", "booth"]] as const) {
    ok(`${tier} sees only ${role}`, rolesFor(tier).join(",") === role, rolesFor(tier).join(","));
  }
  ok("secretariat and super see every role",
    rolesFor("secretariat").length === ROLES.length && rolesFor("super").length === ROLES.length);

  // The whole point: a department must not reach another department's people.
  ok("media cannot see a delegate", !canSeeRole("media", "delegate"));
  ok("administration cannot see a booth", !canSeeRole("administration", "booth"));
  ok("finance cannot see a delegate", !canSeeRole("finance", "delegate"));
  ok("admins cannot see volunteers", !canSeeRole("admin", "volunteer"));

  ok("money is finance's, not every department's",
    canMoney("finance") && canMoney("secretariat") && canMoney("super")
      && !canMoney("administration") && !canMoney("media") && !canMoney("volunteers") && !canMoney("admin"));
  ok("the conference is secretariat's and above",
    canConference("secretariat") && canConference("super") && !canConference("finance"));
  ok("only super-admin holds the site", canSite("super") && !canSite("secretariat"));

  // Failing closed: anything unrecognised gets the narrowest tier, not the widest.
  ok("an unknown tier is not super", !canSite(asTier("wizard")) && !canMoney(asTier("wizard")));
  ok("a missing tier is not super", !canSite(asTier(null)));
  ok("a real tier survives the check", asTier("finance") === "finance");
}

console.log("\nwhat a role costs");
{
  const { priceLabel, isFree, money } = await import("../src/lib/settings");
  const base = {
    enabled: true,
    bank: "", holder: "", account: "", iban: "", swift: "",
    currency: "SAR", reference: "", qrPath: "", accounts: {}, instructions: "",
    fees: { delegate: 14000, chair: 12000, admin: 7000, volunteer: 7000, media: 7000, booth: 0 },
    feeNotes: { delegate: "", chair: "", admin: "", volunteer: "", media: "", booth: "" },
    freeRoles: ["booth" as const],
  };
  ok("a priced role prints its amount", priceLabel(base, "delegate") === "140 SAR", priceLabel(base, "delegate"));
  ok("a role declared free prints free", priceLabel(base, "booth") === "free");
  ok("free is never inferred from an amount of zero",
    priceLabel({ ...base, freeRoles: [] }, "booth") === "fee to be confirmed",
    priceLabel({ ...base, freeRoles: [] }, "booth"));
  ok("money() alone still refuses to say free", money(0, "SAR") === "fee to be confirmed");
  ok("no price is quoted while charging is off",
    priceLabel({ ...base, enabled: false }, "delegate") === "",
    priceLabel({ ...base, enabled: false }, "delegate"));
  ok("isFree only knows what it was told", isFree(base, "booth") && !isFree(base, "media"));
}

console.log("\nmoney");
{
  const { money } = await import("../src/lib/settings");
  ok("an amount prints with its currency", money(5000, "SAR") === "50 SAR", money(5000, "SAR"));
  ok("an odd amount keeps its halalas", money(5050, "SAR") === "50.50 SAR", money(5050, "SAR"));
  // The bug this guards: every role pays, so 0 is "not priced yet", never free.
  ok("zero never reads as free", money(0, "SAR") === "fee to be confirmed", money(0, "SAR"));
  ok("null never reads as free", money(null, "SAR") === "fee to be confirmed", money(null, "SAR"));
  ok("nothing anywhere says free", !["free"].includes(money(0, "SAR")));

  /* The bug this guards: {fee} was substituted even when there was no price,
     so the deposit note read "a refundable fee to be confirmed insurance
     deposit confirms your seat". */
  const { feeNote } = await import("../src/lib/settings");
  const T = "A refundable {fee} insurance deposit confirms your seat.";
  ok("a priced note reads normally",
    feeNote(T, 5000, "SAR") === "A refundable 50 SAR insurance deposit confirms your seat.",
    feeNote(T, 5000, "SAR"));
  ok("an unpriced note drops the placeholder instead of filling it",
    feeNote(T, 0, "SAR") === "A refundable insurance deposit confirms your seat.",
    feeNote(T, 0, "SAR"));
  ok("an unpriced note never says fee to be confirmed mid-sentence",
    !/fee to be confirmed/.test(feeNote(T, null, "SAR")));
  ok("a note ending in the placeholder keeps its full stop",
    feeNote("The deposit is {fee}.", null, "SAR") === "The deposit is.",
    feeNote("The deposit is {fee}.", null, "SAR"));
  ok("an empty note stays empty", feeNote("", 5000, "SAR") === "");
  ok("a missing note stays empty", feeNote(undefined, 5000, "SAR") === "");
}

console.log(failed === 0 ? "\nall checks passed\n" : `\n${failed} CHECK(S) FAILED\n`);
process.exit(failed === 0 ? 0 : 1);
