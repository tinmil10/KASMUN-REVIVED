-- The automatic checker is gone.
--
-- Applications used to be read by a model that could accept a delegate
-- outright. Every place is now decided by a person in the queue, so the
-- columns it wrote and the settings it read have nothing left to say. Dropped
-- rather than left behind: a column nobody writes is a column somebody later
-- reads and believes.
alter table applications drop column if exists ai_verdict;
alter table applications drop column if exists ai_rationale;
alter table applications drop column if exists ai_model;
alter table applications drop column if exists ai_at;

delete from settings where key = 'ai';

-- Charging is off for now, and the booth is free when it comes back on.
-- enabled=false: applications are taken, nobody is asked to transfer anything,
-- and the amounts stay on the row so the board can switch charging on without
-- typing them in again.
update settings
set value = value
          || jsonb_build_object('enabled', false)
          || jsonb_build_object('freeRoles', '["booth"]'::jsonb)
          || jsonb_build_object('fees', (value -> 'fees') || jsonb_build_object('booth', 0)),
    updated_at = now()
where key = 'payment';

-- The booth's note was written around a fee it no longer has.
update settings
set value = jsonb_set(value, '{feeNotes,booth}', '"A booth at KASMUN REVIVED is free. Placement and final approval rest with the Finance & Sponsorship Department."'::jsonb),
    updated_at = now()
where key = 'payment';

-- Nobody is being charged, so nothing is owed: anything still open is closed
-- out rather than left looking like a debt.
update payments set status = 'waived', amount_minor = 0, updated_at = now()
where status in ('due', 'submitted');
