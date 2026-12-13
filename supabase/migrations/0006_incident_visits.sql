-- Keep the parent pet's existing RLS, timeline index and next_due_on >= administered_on.
-- For incidents and visits those dates mean occurrence and optional follow-up.
alter table public.health_records
  drop constraint health_records_category_check,
  add constraint health_records_category_check
    check (category in ('vaccine', 'deworming', 'tick_flea', 'preventive', 'incident', 'visit')),
  add constraint health_records_event_fields check (
    category not in ('incident', 'visit') or (
      ( (category = 'incident' and label in ('Bite', 'Scratch', 'Bite and scratch'))
        or (category = 'visit' and label in ('Vet visit', 'Grooming visit')) )
      and administered_on between date '0001-01-01' and (now() at time zone 'Asia/Manila')::date
      and notes is not null and notes ~ '[^[:space:]]'
      and sticker_key is null and sticker_path is null
    )
  );
