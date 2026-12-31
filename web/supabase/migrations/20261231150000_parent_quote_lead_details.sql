-- Add-only extension of the existing service-role-only adult contact records.
-- Quote data is optional and only valid for a parent class inquiry; no child
-- personal data. Old clients, old rows and unique email/purpose/env stay intact.
alter table public.adult_contact_leads
  add column quote_class_format text,
  add column quote_lesson_minutes smallint,
  add column quote_pack_vnd bigint,
  add column quote_pack_lessons smallint,
  add constraint adult_contact_quote_details_check check (
    (quote_class_format is null and quote_lesson_minutes is null and quote_pack_vnd is null and quote_pack_lessons is null)
    or
    (purpose = 'parent_classes' and placement = 'families'
      and quote_class_format is not null and quote_class_format in ('individual', 'small-group')
      and quote_lesson_minutes is not null and quote_lesson_minutes in (50, 80)
      and quote_pack_vnd is not null and quote_pack_vnd > 0
      and quote_pack_lessons is not null and quote_pack_lessons = 8)
  );
