-- The board is departments, not one staff list. A tier now says which
-- applications a member may see: administration takes delegates and chairs,
-- the single-role departments take their own, finance takes the booths and
-- the money, secretariat takes the conference and super-admin takes the site.
--
-- The existing two values are kept exactly as they are, so nobody's access
-- changes by running this. The mapping from a tier to the roles it can see
-- lives in src/lib/access.ts, not here: it is read on every page and in every
-- action, and splitting it across a migration and the code is how the two
-- drift apart.

alter type eb_tier add value if not exists 'administration';
alter type eb_tier add value if not exists 'admin';
alter type eb_tier add value if not exists 'volunteers';
alter type eb_tier add value if not exists 'media';
alter type eb_tier add value if not exists 'finance';
