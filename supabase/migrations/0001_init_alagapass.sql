-- New Supabase project. Auth and Storage are provided by Supabase.
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
grant usage on schema extensions to authenticated;

create table public.pets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  species text not null check (btrim(species) <> ''),
  breed text,
  birth_date date,
  avatar_path text check (avatar_path like owner_id::text || '/%'),
  created_at timestamptz not null default now()
);
create index pets_owner_idx on public.pets (owner_id);

create table public.health_records (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  category text not null check (category in ('vaccine', 'preventive')),
  label text not null check (btrim(label) <> ''),
  administered_on date not null,
  next_due_on date check (next_due_on >= administered_on),
  clinic text,
  notes text,
  created_at timestamptz not null default now()
);
create index health_records_history_idx on public.health_records (pet_id, administered_on desc);

create table public.pet_places (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  kind text not null check (kind in ('vet', 'pet_friendly')),
  address text not null,
  phone text,
  emergency_service text not null default 'none'
    check (emergency_service in ('24/7', 'after_hours', 'on_call', 'none')),
  location extensions.geography(Point, 4326) not null,
  verified_at timestamptz,
  constraint emergency_vet_contact check (
    emergency_service = 'none' or (kind = 'vet' and nullif(btrim(phone), '') is not null)
  )
);
create index pet_places_location_idx on public.pet_places using gist (location);

alter table public.pets enable row level security;
alter table public.health_records enable row level security;
alter table public.pet_places enable row level security;

-- Remove Supabase's broad default grants, including TRUNCATE.
revoke all on public.pets, public.health_records, public.pet_places from public, anon, authenticated;
grant select, insert, update, delete on public.pets, public.health_records to authenticated;
grant select on public.pet_places to authenticated;

create policy pets_owner_only on public.pets
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Check both the old and new parent so an update cannot transfer a record.
create policy records_pet_owner_only on public.health_records
  for all to authenticated
  using (exists (
    select 1 from public.pets p
    where p.id = health_records.pet_id and p.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.pets p
    where p.id = health_records.pet_id and p.owner_id = (select auth.uid())
  ));

create policy places_read_only on public.pet_places
  for select to authenticated using (true);

create function public.nearby_pet_places(
  p_latitude double precision,
  p_longitude double precision,
  p_radius_m integer default 5000,
  p_kind text default null,
  p_emergency_only boolean default false
)
returns table (
  id uuid, name text, kind text, address text, phone text,
  emergency_service text, verified_at timestamptz,
  latitude double precision, longitude double precision, distance_m double precision
)
language plpgsql stable security invoker
set search_path = ''
as $$
declare
  origin extensions.geography;
begin
  if p_latitude is null or p_latitude not between -90 and 90
     or p_longitude is null or p_longitude not between -180 and 180
     or p_radius_m is null or p_radius_m not between 1 and 50000
     or p_kind not in ('vet', 'pet_friendly') or p_emergency_only is null then
    raise exception 'Invalid search center, radius (1-50000 meters) or filter'
      using errcode = '22023';
  end if;

  origin := extensions.st_setsrid(
    extensions.st_makepoint(p_longitude, p_latitude), 4326
  )::extensions.geography;

  return query
    select p.id, p.name, p.kind, p.address, p.phone, p.emergency_service, p.verified_at,
           extensions.st_y(p.location::extensions.geometry),
           extensions.st_x(p.location::extensions.geometry),
           extensions.st_distance(p.location, origin) as distance_m
    from public.pet_places p
    where extensions.st_dwithin(p.location, origin, p_radius_m)
      and (p_kind is null or p.kind = p_kind)
      and (not p_emergency_only or p.emergency_service = '24/7')
    order by distance_m, p.id;
end;
$$;

revoke all on function public.nearby_pet_places(double precision, double precision, integer, text, boolean)
  from public, anon, authenticated;
grant execute on function public.nearby_pet_places(double precision, double precision, integer, text, boolean)
  to authenticated;

-- Public downloads. Only upload avatars intended for public display.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pet-media', 'pet-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy pet_media_upload_own_folder on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'pet-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Allow owners to list and remove their avatars. Use fresh filenames for replacements.
create policy pet_media_list_own_folder on storage.objects
  for select to authenticated
  using (
    bucket_id = 'pet-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy pet_media_delete_own_folder on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'pet-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Approximate demo pins in longitude/latitude order. Leave verified_at NULL until
-- the branch confirms its contact number, entrance and service or admission rules.
insert into public.pet_places (name, kind, address, phone, emergency_service, location)
values
  ('Vets in Practice Mandaluyong', 'vet', '63 Maysilo Circle corner Boni Avenue, Mandaluyong',
   '+63285311581', 'after_hours', 'SRID=4326;POINT(121.03291 14.57801)'),
  ('Pendragon Veterinary Clinic QC', 'vet', '107-A Kalayaan Avenue, Diliman, Quezon City',
   '+63288120957', 'on_call', 'SRID=4326;POINT(121.05382 14.64363)'),
  ('Biyaya Animal Care Mandala Pet Hospital', 'vet', 'Mandala Park, 312 Shaw Boulevard, Mandaluyong',
   '+639171420171', '24/7', 'SRID=4326;POINT(121.04133 14.58858)'),
  ('SM Aura', 'pet_friendly', 'McKinley Parkway, Bonifacio Global City, Taguig',
   null, 'none', 'SRID=4326;POINT(121.05328 14.54554)'),
  ('Eastwood Mall', 'pet_friendly', 'Orchard Road, Eastwood City, Quezon City',
   null, 'none', 'SRID=4326;POINT(121.07982 14.61024)');
