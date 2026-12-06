-- A keyed (HMAC) digest of the code, so sign-in can find the one row to
-- scrypt-verify instead of hashing against every row. Keyed with
-- SESSION_SECRET, so the column on its own reveals nothing.
alter table access_codes add column code_lookup text;
update access_codes set code_lookup = id::text where code_lookup is null;
alter table access_codes alter column code_lookup set not null;
create unique index access_codes_lookup_key on access_codes (code_lookup);
drop index if exists access_codes_hash_idx;
