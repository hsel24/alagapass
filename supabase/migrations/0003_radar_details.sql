-- NULL means unconfirmed. Never infer payment support from a chain or a nearby branch.
alter table public.pet_places
  add column accepts_gcash boolean,
  add column consultation_fee_php numeric(10,2) check (consultation_fee_php >= 0),
  add column emergency_fee_php numeric(10,2) check (emergency_fee_php >= 0),
  add column fee_note text,
  add column spot_type text check (spot_type in ('mall', 'cafe', 'other')),
  add column pet_rules text,
  add constraint place_details_match_kind check (
    (kind = 'vet' and spot_type is null and pet_rules is null) or
    (kind = 'pet_friendly' and consultation_fee_php is null and emergency_fee_php is null and fee_note is null)
  );

-- Published guidance for the demo listings. Leave verified_at for direct branch confirmation.
-- https://www.pendragonvet.com/services.html
update public.pet_places
set consultation_fee_php = 600, emergency_fee_php = 1300,
    fee_note = 'Resident consult and emergency walk-in rates during regular hours. After-hours emergency consults cost ₱1,600–₱2,500.'
where kind = 'vet' and name = 'Pendragon Veterinary Clinic QC' and verified_at is null
  and consultation_fee_php is null and emergency_fee_php is null and fee_note is null;

-- https://philstarlife.com/living/872600-common-pet-policies-ph-malls
update public.pet_places
set spot_type = 'mall', pet_rules = 'Use a leash or carrier. Diapers are encouraged. Register separately for Paw Park access.'
where kind = 'pet_friendly' and name = 'SM Aura' and verified_at is null and pet_rules is null;

update public.pet_places
set spot_type = 'mall', pet_rules = 'Bring the mall’s digital pet pass. Use a leash or carrier. Diapers are encouraged.'
where kind = 'pet_friendly' and name = 'Eastwood Mall' and verified_at is null and pet_rules is null;

-- PostgreSQL requires a new function definition when the returned columns change.
drop function public.nearby_pet_places(double precision, double precision, integer, text, boolean);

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
  latitude double precision, longitude double precision, distance_m double precision,
  accepts_gcash boolean, consultation_fee_php numeric, emergency_fee_php numeric,
  fee_note text, spot_type text, pet_rules text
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
           extensions.st_distance(p.location, origin) as distance_m,
           p.accepts_gcash, p.consultation_fee_php, p.emergency_fee_php,
           p.fee_note, p.spot_type, p.pet_rules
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
