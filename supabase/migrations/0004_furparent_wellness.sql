-- A private log per pet. Integer grams and centavos preserve exact quantities.
create table public.pet_wellness (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  logged_on date not null check (
    logged_on >= date '0001-01-01' and logged_on <= (now() at time zone 'Asia/Manila')::date
  ),
  kind text not null check (kind in ('weight', 'expense')),
  weight_g integer check (weight_g > 0),
  amount_centavos integer check (amount_centavos > 0),
  category text check (category in ('Vaccine/Vet', 'Meds/Preventives', 'Food', 'Grooming', 'Other')),
  note text check (char_length(note) <= 240),
  created_at timestamptz not null default now(),
  constraint wellness_fields_match_kind check (
    (kind = 'weight' and weight_g is not null and amount_centavos is null and category is null and note is null)
    or (kind = 'expense' and weight_g is null and amount_centavos is not null and category is not null)
  )
);

create index pet_wellness_history_idx
  on public.pet_wellness (pet_id, logged_on desc, created_at desc, id desc);

alter table public.pet_wellness enable row level security;
revoke all on public.pet_wellness from public, anon, authenticated;
grant select, insert, delete on public.pet_wellness to authenticated;

-- Corrections are delete and re-log. The parent pet determines ownership.
create policy wellness_pet_owner_only on public.pet_wellness
  for all to authenticated
  using (exists (
    select 1 from public.pets p
    where p.id = pet_wellness.pet_id and p.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.pets p
    where p.id = pet_wellness.pet_id and p.owner_id = (select auth.uid())
  ));
