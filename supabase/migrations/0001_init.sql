-- KASMUN REVIVED — headquarters schema
--
-- Nothing in here is reachable from the browser. RLS is on for every table and
-- no policy is granted to anon or authenticated, so the only way in is a route
-- handler holding the service role key. The anon key is still used client-side
-- for Storage uploads, which are governed by bucket policies below.

create type app_role   as enum ('delegate','chair','admin','volunteer','media','booth');
create type app_status as enum ('submitted','under_review','accepted','rejected','waitlisted','withdrawn');
create type eb_tier    as enum ('secretariat','super');

-- ---------------------------------------------------------------- settings --
-- One row per settings group. Everything the Executive Board can edit without
-- a code change lives here: conference identity, application windows, fees and
-- bank details (deliberately blank), AI thresholds.
create table settings (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- -------------------------------------------------------------- committees --
-- Seeded empty on purpose: the list is the winners of the comeback vote, and
-- the board pastes them in from the EB panel.
create table committees (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  blurb      text not null default '',
  seats      int,                      -- null = uncapped
  chair_code text,                     -- optional per-committee dais code
  sort       int  not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ applications --
create table applications (
  id             uuid primary key default gen_random_uuid(),
  role           app_role   not null,
  status         app_status not null default 'submitted',

  -- lifted out of answers for search, dedupe and badges
  full_name      text not null,
  email          text not null,
  phone          text,
  school         text,

  answers        jsonb not null default '{}'::jsonb,  -- keyed by question id
  files          jsonb not null default '[]'::jsonb,  -- [{qid,path,name,type,size}]
  committee_prefs text[] not null default '{}',
  locale         text not null default 'en',

  -- AI evaluation. Board-only; never serialised to an applicant.
  ai_score       int,
  ai_verdict     text,        -- 'accept' | 'review'
  ai_rationale   text,
  ai_breakdown   jsonb,
  ai_model       text,
  ai_at          timestamptz,

  -- decision
  decided_by     text,        -- 'ai' or an EB member's email
  decided_at     timestamptz,
  decision_note  text,
  committee_id   uuid references committees(id) on delete set null,

  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- one application per person per role; re-applying updates the same row
create unique index applications_role_email_key on applications (role, lower(email));
create index applications_status_idx  on applications (status, role, created_at desc);
create index applications_pending_idx on applications (role, created_at desc) where status in ('submitted','under_review');

-- ------------------------------------------------------------ access codes --
-- The reference code an accepted person logs in with.
--
-- code_hash verifies a sign-in. code_enc is the same code sealed with a key
-- derived from SESSION_SECRET, so the board can read a code back out to resend
-- it without the database alone being enough to walk in the door.
create table access_codes (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references applications(id) on delete cascade,
  role           app_role not null,
  code_prefix    text not null,          -- e.g. KAS-DEL
  code_hint      text not null,          -- last two characters, for support
  code_hash      text not null,
  code_enc       text not null,
  issued_at      timestamptz not null default now(),
  issued_by      text,
  revoked_at     timestamptz,
  last_login_at  timestamptz,
  login_count    int not null default 0
);
create index access_codes_hash_idx on access_codes (code_hash) where revoked_at is null;

-- --------------------------------------------------------------- eb roster --
create table eb_members (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null,
  department    text,
  tier          eb_tier not null default 'secretariat',
  password_hash text not null,
  must_change   boolean not null default true,
  active        boolean not null default true,
  last_login_at timestamptz,
  created_at    timestamptz not null default now()
);
create unique index eb_members_email_key on eb_members (lower(email));

-- ---------------------------------------------------------------- payments --
create table payments (
  id              uuid primary key default gen_random_uuid(),
  application_id  uuid not null unique references applications(id) on delete cascade,
  role            app_role not null,
  amount_minor    int,                       -- halalas; null until a fee is set
  currency        text not null default 'SAR',
  status          text not null default 'due', -- due|submitted|paid|waived|refunded
  receipt_path    text,
  receipt_name    text,
  receipt_at      timestamptz,
  marked_paid_by  text,
  marked_paid_at  timestamptz,
  note            text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index payments_status_idx on payments (status, role);

-- --------------------------------------------------------------- audit log --
create table audit_log (
  id           bigserial primary key,
  at           timestamptz not null default now(),
  actor        text not null,            -- EB email, 'ai', 'applicant:XX', 'system'
  action       text not null,
  subject_type text,
  subject_id   text,
  detail       jsonb not null default '{}'::jsonb,
  ip           text
);
create index audit_log_at_idx on audit_log (at desc);
create index audit_log_subject_idx on audit_log (subject_type, subject_id, at desc);

-- ------------------------------------------------------------ updated_at ---
create or replace function touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger applications_touch before update on applications
  for each row execute function touch_updated_at();
create trigger payments_touch before update on payments
  for each row execute function touch_updated_at();

-- ------------------------------------------------------------------- RLS ---
-- On, with no policies: anon and authenticated get nothing. Server routes use
-- the service role, which bypasses RLS.
alter table settings     enable row level security;
alter table committees   enable row level security;
alter table applications enable row level security;
alter table access_codes enable row level security;
alter table eb_members   enable row level security;
alter table payments     enable row level security;
alter table audit_log    enable row level security;

revoke all on all tables in schema public from anon, authenticated;
