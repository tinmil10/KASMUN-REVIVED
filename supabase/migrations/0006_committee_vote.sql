-- ---------------------------------------------------------------------------
-- The comeback vote: which committees return.
--
-- Candidates live apart from `committees` on purpose. `vote_options` is the
-- ballot; `committees` is the conference. The board promotes winners across
-- when the vote closes, so a ballot can be edited freely without touching
-- anyone's allocation.
-- ---------------------------------------------------------------------------

create table vote_options (
  id         uuid primary key default gen_random_uuid(),
  acronym    text not null check (char_length(btrim(acronym)) between 1 and 12),
  name       text not null check (char_length(btrim(name)) between 1 and 120),
  blurb      text not null default '' check (char_length(blurb) <= 200),
  icon       text not null default 'committees' check (icon ~ '^[a-z0-9-]{1,32}$'),
  sort       int  not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index vote_options_acronym_key on vote_options (upper(btrim(acronym)));
create index vote_options_sort_idx on vote_options (sort, acronym);

-- One ballot per device. voter_hash is a keyed digest of a random id held in a
-- signed, http-only cookie — so the row cannot be walked back to a person, and
-- the same browser cannot vote twice.
create table ballots (
  id         uuid primary key default gen_random_uuid(),
  voter_hash text not null unique,
  flagged    boolean not null default false,
  flag_reason text check (flag_reason is null or char_length(flag_reason) <= 200),
  created_at timestamptz not null default now()
);
create index ballots_created_at_idx on ballots (created_at desc);
create index ballots_flagged_idx on ballots (flagged) where flagged;

create table ballot_picks (
  ballot_id uuid not null references ballots (id) on delete cascade,
  option_id uuid not null references vote_options (id) on delete cascade,
  rank      int  not null default 0,
  primary key (ballot_id, option_id)
);
create index ballot_picks_option_idx on ballot_picks (option_id);

-- Counting in the database rather than in the app: one round trip, and the
-- tallies cannot drift from the picks.
create or replace function vote_results()
returns table (
  option_id uuid, acronym text, name text, blurb text, icon text, votes bigint
)
language sql stable set search_path = '' as $$
  select o.id, o.acronym, o.name, o.blurb, o.icon, count(p.ballot_id)
  from public.vote_options o
  left join public.ballot_picks p on p.option_id = o.id
  where o.active
  group by o.id, o.acronym, o.name, o.blurb, o.icon
  order by count(p.ballot_id) desc, o.sort asc, o.acronym asc;
$$;

-- Same posture as every other table: RLS on, no policies, nothing for anon.
alter table vote_options enable row level security;
alter table ballots      enable row level security;
alter table ballot_picks enable row level security;

revoke all on vote_options from anon, authenticated;
revoke all on ballots      from anon, authenticated;
revoke all on ballot_picks from anon, authenticated;
revoke all on function vote_results() from anon, authenticated;

-- Vote settings. Closed until the board opens it, so publishing the site does
-- not accidentally start a vote.
insert into settings (key, value) values
('vote', jsonb_build_object(
  'enabled',   false,
  'opensAt',   null,
  'closesAt',  null,
  'maxPicks',  3,
  'results',   'live',
  'question',  'Which committees should come back?',
  'promoted',  false
))
on conflict (key) do nothing;
