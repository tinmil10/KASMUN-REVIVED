-- The vote stops being a page of its own.
--
-- Picking committees used to happen twice: once on the public ballot at /vote,
-- and again, vaguely, in the board's allocation. The ballot is now the
-- delegate form's own question — a delegate picks up to six committees while
-- applying, and the preference is stored on the application where the board
-- already reads it. So the ballot, its tables and its settings row go.
--
-- The sixteen acronyms that were live on the ballot become the conference's
-- committee list. Names only, no descriptions: the board writes those at
-- /eb/committees rather than this migration inventing them.

-- The ballot, bottom up. ballot_picks references both of the others.
drop function if exists vote_results();
drop table if exists ballot_picks;
drop table if exists ballots;
drop table if exists vote_options;

delete from settings where key = 'vote';

-- Seeded by slug so a re-run is a no-op rather than sixteen duplicates.
insert into committees (slug, name, blurb, sort, active) values
  ('who',   'WHO',   '',  0, true),
  ('ieic',  'IEIC',  '',  1, true),
  ('es',    'ES',    '',  2, true),
  ('cj',    'CJ',    '',  3, true),
  ('imf',   'IMF',   '',  4, true),
  ('ra',    'RA',    '',  5, true),
  ('unsc',  'UNSC',  '',  6, true),
  ('isf',   'ISF',   '',  7, true),
  ('unodc', 'UNODC', '',  8, true),
  ('ara',   'ARA',   '',  9, true),
  ('ga',    'GA',    '', 10, true),
  ('fac',   'FAC',   '', 11, true),
  ('unf',   'UNF',   '', 12, true),
  ('syec',  'SYEC',  '', 13, true),
  ('erc',   'ERC',   '', 14, true),
  ('cc',    'CC',    '', 15, true)
on conflict (slug) do update
  set name = excluded.name, sort = excluded.sort, active = true;
