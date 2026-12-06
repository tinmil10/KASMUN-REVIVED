-- The vote is this site's own page. It was briefly possible to point every
-- "vote" button at a separate deployment, which meant the ballot, the
-- committees and the tally lived in two places at once; the setting is gone
-- and so is the redirect.

update settings
set value = (value - 'voteUrl'),
    updated_at = now()
where key = 'conference';
