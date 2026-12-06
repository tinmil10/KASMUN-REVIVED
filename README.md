# KASMUN REVIVED

Applications, allocations, reference codes and payments for KASMUN REVIVED.
Six application forms, an executive board panel, an applicant portal, and
automatic scoring of delegate applications.

Built on the same identity as the committee comeback vote
([kasmun-vote](https://github.com/omarelsd72/kasmun-vote)): reboot blue, the
cut through the headlines, status chips, signal rings.

- **Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres + Storage) · Vercel
- **Supabase project:** `kasmun-hq` (`bovwjqpsuqawsmvpvldm`)

---

## Who sees what

| path | who |
|---|---|
| `/` · `/apply` · `/apply/[role]` · `/vote` | anyone |
| `/portal` · `/portal/pay` | an accepted applicant, with their reference code |
| `/eb` | the executive board, email + password |
| `/eb/insights` · `/eb/queue` · `/eb/people` · `/eb/vote` · `/eb/committees` · `/eb/settings` | any board member |
| `/eb/roster` · `/eb/log` · promoting winners · payment and scoring settings | super-admins only |

Row Level Security is **on for every table with no policies granted**, so the
anon key can read nothing. Every read and write goes through a server route
holding the service role key. The two storage buckets are private; uploads use
short-lived signed URLs minted server-side, so the browser never chooses a path
and never holds a storage credential.

---

## Setting it up

You need Node 20.9+, the Supabase project, and a key from any scoring provider
if you want automatic scoring.

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

### Environment variables

| name | where it comes from | needed for |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | everything |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same page, publishable key | file uploads |
| `SUPABASE_SERVICE_ROLE_KEY` | same page, **service_role** — server only | everything |
| `SESSION_SECRET` | `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` | sessions, sealed codes |
| `AI_API_KEY` | your scoring provider | scoring (optional) |
| `AI_BASE_URL` | defaults to Google AI Studio | scoring |
| `AI_MODEL` | defaults to `gemini-2.5-flash` | scoring |

`SESSION_SECRET` also derives the key that seals reference codes. **Changing it
makes every issued code unreadable by the board and signs everyone out** — the
codes still work for their holders, but you will not be able to resend them.

### The database

`supabase/migrations/` holds the whole thing, in order, and all five are
already applied to the `kasmun-hq` project:

| file | what it does |
|---|---|
| `0001_init.sql` | types, tables, indexes, RLS on with no policies |
| `0002_seed_settings.sql` | default settings — fees, windows, scoring, empty bank details |
| `0003_storage_buckets.sql` | the two private buckets |
| `0004_seed_eb_supreme.sql` | the first super-admin, and the last-super guard rail |
| `0005_access_codes_lookup.sql` | the keyed lookup column for reference codes |
| `0006_committee_vote.sql` | the comeback vote: ballot, votes, tally function |

A fresh project needs them run in that order.

### Checks

```bash
SESSION_SECRET=... AI_API_KEY=stub npm run smoke
```

Two offline suites, no network and no database. `scripts/smoke.ts` covers
password and code hashing, the sealed copy of a code, session tokens, reading a
code a human mistyped, and the six question sets. `scripts/score.smoke.mts`
stubs the provider and covers what happens to whatever a model returns —
fenced JSON, prose around it, scores over the maximum, negatives, strings,
nulls, missing dimensions, a 500 — and asserts that no input of any kind
produces a verdict other than accept or review.

---

## First run

1. Sign in at `/eb` with a board email. An account with no password set chooses
   one on first sign-in. A super-admin can instead type a password when adding
   someone and pass it on themselves — **Board** shows which accounts are still
   unclaimed.
2. **Settings → the conference**: name, dates, venue, contact email.
3. **The vote**: paste the candidate committees, set how many each person may
   pick, and open it. When it closes, **promote the winners** copies the top of
   the ballot into the committee list. You can also skip the vote entirely and
   type the committees straight into **Committees**.
4. **Settings → payment**: fees per role and the bank account. Until the
   account has an IBAN or account number, the payment screen tells applicants
   the details are coming and does not ask them to transfer anything.
5. **Settings → automatic scoring**: threshold and which roles auto-accept.
6. **Board**: add the rest of the executive board.

---

## How a person moves through it

```
apply  →  scored (delegates)  →  accepted           →  reference code
                              ↘  queued for the board →  accepted → code
                                                      ↘  waitlisted / rejected
```

An accepted person signs in at `/portal` with their code and sees their
allocation, what they owe, and the answers they gave. `/portal/pay` carries the
transfer details and takes a receipt. The board confirms payment by hand — a
receipt is a claim, not a payment.

### Reference codes

`KAS-DEL-7F3K2`: a per-role prefix and five characters from an alphabet with no
`I`, `O`, `0`, `1` or `L`, because these get read aloud and written down.
Stored three ways — a scrypt hash to check a sign-in, a keyed digest to find the
row, and a sealed copy so the board can read one back out to resend it. The
database on its own is not enough to sign in as somebody.

### Automatic scoring

Delegate applications are scored out of 100 against weights the board sets
(motivation, committee reasoning, situational answers, skills, experience).
At or above the threshold the application is accepted, a code is issued and
payment opens. Below it, it goes to the board's queue.

**The model never rejects anyone.** It only moves applications forward. If
scoring fails or no API key is set, applications simply wait for the board.

The provider is not fixed. `src/lib/ai.ts` speaks the OpenAI
`/chat/completions` shape over plain `fetch` with no SDK, so Google, Groq,
OpenRouter, DeepSeek, Mistral, OpenAI and Vercel's AI Gateway all work by
setting `AI_BASE_URL` and `AI_MODEL`. The default is Google AI Studio
(`gemini-2.5-flash`) because it has a free tier. The board can change the model
from **Settings → automatic scoring** without a redeploy; changing provider
means changing the two environment variables.

First-timers are protected: when `firstTimerFairness` is on, a thin experience
answer scores low on that dimension alone and cannot drag the other four down,
so a thoughtful first-timer can clear the threshold on the strength of their
other answers.

Applicant answers are fenced and the model is told they are data. An
application that tries to instruct the model is scored as the poor answer it is
and flagged. Scores and rationales are board-only and never reach the portal.

Every decision is in `/eb/log`, with the model writing as `ai`.

---

## Notes on the identity

The brand's three faces — Blanka, TT RQND Pro Ultrawide, Neo Tech Pro — exist
only inside Canva and are set as outlines in the brand guide, so there are no
web font files. This site stands in Oxanium, Michroma and Exo 2 in the same
three roles, which is exactly what the vote site does, so the two read as one
identity rather than two near-misses. Swap the three lines at the top of
`src/app/layout.tsx` if the real files ever arrive.

The cut is a real mask through the type: 17% of the cap height, centred at 52%,
as the guide specifies. One pink thing per layout.

---

## The comeback vote

The vote runs on its own site. Put its address in **Settings → the conference**
and every vote button on this site goes straight there, with `/vote`
redirecting to it, so shared links still land in the right place.

Leave that address empty and the ballot built into this site is used instead.
It is kept because it works and costs nothing to keep:

`/vote` is a public ballot: the board lists candidate committees, sets how many
each person may pick, and opens it. One ballot per browser — a random id in an
http-only cookie, stored only as a keyed digest, so the table cannot be walked
back to a person. A voter can change their picks while the vote is open.

This is a device check, not an identity check, and the board page says so.
Someone determined can clear a cookie and vote again. The board sees the ballot
count and can clear the round.

Tallying happens in Postgres (`vote_results()`), so the counts cannot drift
from the picks. **Promote the winners** copies the top N into `committees`; it
only ever adds, so a committee the board typed in by hand is never removed.

---

## When something breaks

`/api/health` reports which required environment variables are missing by name,
whether Supabase answers, whether anyone can sign in, and whether sessions sign
and verify. It never returns a secret's value. A 500 anywhere is usually a
missing variable, and that page names it.

---

## Insights

`/eb/insights` is where a board member lands after signing in: applications
over the last thirty days, splits by role and status, how much of the deciding
the model did, money expected against money collected, where applicants come
from, and how many reference codes have actually been used.

It is one read of each table, counted in memory, so every figure on the page
comes from the same instant. A dashboard whose total disagrees with its own
breakdown is worse than no dashboard.
