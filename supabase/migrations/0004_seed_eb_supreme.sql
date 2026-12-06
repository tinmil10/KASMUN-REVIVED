-- The supreme account. password_hash is empty on purpose: an unclaimed member
-- sets their own password at first sign-in, so no temporary password has to be
-- written down, sent, or typed into a chat window.
insert into eb_members (name, email, department, tier, password_hash, must_change, active)
values ('Supreme', 'tinmil814@gmail.com', 'Executive Board', 'super', '', true, true)
on conflict do nothing;

-- Guard rail: there must always be at least one active super. This stops the
-- board from locking itself out by demoting or deactivating the last one.
create or replace function assert_super_remains() returns trigger
language plpgsql as $$
begin
  if not exists (
    select 1 from eb_members
    where active and tier = 'super' and id <> coalesce(new.id, old.id)
  ) and (tg_op = 'DELETE' or new.tier <> 'super' or not new.active) then
    raise exception 'at least one active super-admin must remain';
  end if;
  return coalesce(new, old);
end $$;

create trigger eb_members_keep_super
  before update or delete on eb_members
  for each row execute function assert_super_remains();
