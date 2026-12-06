insert into settings (key, value) values
('conference', jsonb_build_object(
  'name',    'KASMUN REVIVED',
  'short',   'KASMUN',
  'tagline', 'the committees come back',
  'edition', '',
  'dates',   '',
  'venue',   '',
  'city',    '',
  'contactEmail', '',
  'instagram',    '',
  -- The comeback vote runs on its own site; every vote button points there.
  'voteUrl', 'https://kasmun-vote.vercel.app'
)),

-- Per-role application windows. open/close are ISO timestamps or null for
-- "no bound"; enabled false closes the form regardless of dates.
('windows', jsonb_build_object(
  'delegate',  jsonb_build_object('enabled', true,  'open', null, 'close', null),
  'chair',     jsonb_build_object('enabled', true,  'open', null, 'close', null),
  'admin',     jsonb_build_object('enabled', true,  'open', null, 'close', null),
  'volunteer', jsonb_build_object('enabled', true,  'open', null, 'close', null),
  'media',     jsonb_build_object('enabled', true,  'open', null, 'close', null),
  'booth',     jsonb_build_object('enabled', true,  'open', null, 'close', null)
)),

-- Seat caps per role. null = uncapped. Committee seats live on the committee.
('capacity', jsonb_build_object(
  'delegate', null, 'chair', null, 'admin', null,
  'volunteer', null, 'media', null, 'booth', null
)),

-- Bank details are intentionally empty: the board fills these in from the
-- panel before the payment screen is shown to anyone. `accounts` overrides the
-- top-level account per role, so a refundable delegate deposit can be taken
-- somewhere separate from the fees.
('payment', jsonb_build_object(
  'currency', 'SAR',
  'bank', '', 'holder', '', 'account', '', 'iban', '', 'swift', '',
  'reference', '',
  'qrPath', '',
  'accounts', jsonb_build_object(
    'delegate', jsonb_build_object('bank','', 'holder','', 'account','', 'iban','', 'swift','')
  ),
  -- Every role carries a fee; the amounts are the board's to set. 0 shows as
  -- "fee to be confirmed" rather than as free.
  'fees', jsonb_build_object(
    'delegate', 0, 'chair', 0, 'admin', 0,
    'volunteer', 0, 'media', 0, 'booth', 0
  ),
  'feeNotes', jsonb_build_object(
    'delegate', 'A refundable {fee} insurance deposit confirms your seat. It is not a fee, and it is returned to you in full once you attend.',
    'chair', '', 'admin', '', 'volunteer', '', 'media', '', 'booth', ''
  ),
  'instructions', 'Transfer the amount above, then upload your receipt here. Your place is held once the board confirms the payment.'
)),

-- AI evaluation. Accept at or above the threshold, everything else goes to the
-- board. The AI never rejects. autoAcceptRoles is deliberately delegate-only.
-- `model` is whatever the configured provider serves; the provider itself is
-- set by AI_BASE_URL in the deployment, not here.
('ai', jsonb_build_object(
  'enabled', true,
  'model', 'gemini-2.5-flash',
  'threshold', 80,
  'autoAcceptRoles', jsonb_build_array('delegate'),
  'firstTimerFairness', true,
  'weights', jsonb_build_object(
    'motivation', 25, 'committeeReasoning', 20, 'situational', 25,
    'skills', 20, 'experience', 10
  ),
  'showRationaleToApplicant', false
))
on conflict (key) do nothing;
