-- Adding a board member silently did nothing.
--
-- Uniqueness on this table was a unique INDEX on lower(email). PostgREST can
-- only resolve an `on conflict` target against a real constraint, never an
-- expression index, so every upsert from the roster page was rejected — and
-- the action ignored the error, so the page simply redrew without the person
-- on it. The same mistake was caught on vote_options before it shipped.
--
-- Emails are normalised to lowercase on write, so a plain column constraint
-- gives the same case-insensitive uniqueness the index was there for. The
-- check keeps that true even if something later writes around the app.

update eb_members
set email = lower(btrim(email))
where email <> lower(btrim(email));

drop index if exists eb_members_email_key;

alter table eb_members add constraint eb_members_email_key unique (email);
alter table eb_members add constraint eb_members_email_lowercase
  check (email = lower(btrim(email)));
