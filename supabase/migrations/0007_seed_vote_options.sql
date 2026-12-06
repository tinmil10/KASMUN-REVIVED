-- The ballot's uniqueness was an expression index, upper(btrim(acronym)).
-- PostgREST can only resolve `on conflict` against a constraint on the column
-- itself, so an upsert from the panel could never match it. Acronyms are
-- written in capitals anyway, so a plain unique column is both simpler and the
-- thing the application can actually use; the panel uppercases on the way in.
drop index if exists vote_options_acronym_key;
update vote_options set acronym = upper(btrim(acronym));
alter table vote_options add constraint vote_options_acronym_key unique (acronym);

-- The same committees that stood in the comeback vote, in the same order and
-- with the same pixel icons, minus NTS.
--
-- The vote site never had full names for these — its seed carried placeholders
-- and the site showed the acronym alone. The same holds here: `name` repeats
-- the acronym, and the ballot prints a second line only when the board gives
-- one ("UNSC — the security council" in the panel).
insert into vote_options (acronym, name, icon, sort) values
  ('WHO',   'WHO',   'medic',       0),
  ('IEIC',  'IEIC',  'chip',        1),
  ('ES',    'ES',    'leaf',        2),
  ('CJ',    'CJ',    'scales',      3),
  ('IMF',   'IMF',   'coin',        4),
  ('RA',    'RA',    'book',        5),
  ('UNSC',  'UNSC',  'shield',      6),
  ('ISF',   'ISF',   'flag',        7),
  ('UNODC', 'UNODC', 'power',       8),
  ('META',  'META',  'media',       9),
  ('ARA',   'ARA',   'chat',       10),
  ('GA',    'GA',    'mic',        11),
  ('FAC',   'FAC',   'crown',      12),
  ('UNF',   'UNF',   'building',   13),
  ('SYEC',  'SYEC',  'committees', 14),
  ('ERC',   'ERC',   'flame',      15),
  ('CC',    'CC',    'podium',     16)
on conflict (acronym) do nothing;
