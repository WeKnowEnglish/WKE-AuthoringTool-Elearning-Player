-- Extend existing explicit adult contacts with precise homepage interests.
-- No rows, privileges, environment classification, or consent are changed.
alter table public.adult_contact_leads
  drop constraint adult_contact_leads_purpose_check,
  drop constraint adult_contact_placement_matches_purpose,
  add constraint adult_contact_leads_purpose_check
    check (purpose in ('teacher_beta','parent_classes','free_resources','connect_students','learn_english')),
  add constraint adult_contact_placement_matches_purpose check (
    (purpose = 'teacher_beta' and placement in ('homepage','resource_unlock','resources'))
    or (purpose = 'parent_classes' and placement = 'families')
    or (purpose in ('free_resources','connect_students','learn_english') and placement = 'homepage')
  );
comment on table public.adult_contact_leads is
  'Service-only explicit adult requests for one reply about selected interest. Not a mailing list, account creation, a booked class, or student data.';
