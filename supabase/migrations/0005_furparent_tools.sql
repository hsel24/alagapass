-- Private per-pet preparation list and emergency sheet, separate from passport data.
create table public.pet_outings (
  pet_id uuid primary key references public.pets(id) on delete cascade,
  revision integer not null default 1 check (revision > 0),
  custom_items text[] not null default '{}',
  checked_items text[] not null default '{}',
  contact_phone text not null default '' check (char_length(contact_phone) <= 32),
  tag_id text not null default '' check (char_length(tag_id) <= 80),
  markings text not null default '' check (char_length(markings) <= 300),
  medical_notes text not null default '' check (char_length(medical_notes) <= 500),
  constraint bounded_checklist check (
    cardinality(custom_items) <= 30 and cardinality(checked_items) <= 35
    and char_length(array_to_string(custom_items, '')) <= 2400
    and array_position(custom_items, null) is null and array_position(checked_items, null) is null
    and checked_items <@ (custom_items || array[
      'Updated Anti-Rabies', 'Leash/Harness or Carrier', 'Pet Diapers',
      'Water & Bowl', 'Emergency Vet Contact'
    ])
  )
);

alter table public.pet_outings enable row level security;
revoke all on public.pet_outings from public, anon, authenticated;
grant select, insert on public.pet_outings to authenticated;
grant update (revision, custom_items, checked_items, contact_phone, tag_id, markings, medical_notes)
  on public.pet_outings to authenticated;

create policy pet_outings_owner_only on public.pet_outings
  for all to authenticated
  using (exists (
    select 1 from public.pets p
    where p.id = pet_outings.pet_id and p.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.pets p
    where p.id = pet_outings.pet_id and p.owner_id = (select auth.uid())
  ));
