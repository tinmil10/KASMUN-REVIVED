-- The checker does not grade. It answers one question — accept this delegate
-- outright, or send the application to a person — so the score, the rubric
-- breakdown, the per-dimension weights and the pass threshold all go away.
-- A number out of a hundred was never shown to an applicant and only gave the
-- board something to argue with.

alter table applications drop column if exists ai_score;
alter table applications drop column if exists ai_breakdown;

update settings
set value = (value - 'threshold' - 'weights'),
    updated_at = now()
where key = 'ai';
