-- Private buckets. No anon/authenticated policies are created, so the only
-- way in or out is a signed URL minted by a server route holding the service
-- role key. Applicants upload to a signed PUT url; the board reads through
-- signed GET urls that expire.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('applications', 'applications', false, 20971520,
   array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf']),
  ('receipts', 'receipts', false, 20971520,
   array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do update
  set file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types,
      public             = excluded.public;
