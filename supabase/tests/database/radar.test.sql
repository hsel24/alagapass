begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(10);

-- Isolate these synthetic fixtures from the Metro Manila seeds.
insert into public.pet_places (name, kind, address, emergency_service, phone, location,
  accepts_gcash, consultation_fee_php, emergency_fee_php, spot_type, pet_rules)
values
  ('A', 'vet', 'Test', 'on_call', 'test', 'SRID=4326;POINT(120 14)', false, 0, null, null, null),
  ('B', 'vet', 'Test', '24/7', 'test', 'SRID=4326;POINT(120 14.005)', true, 500, 1250, null, null),
  ('C', 'pet_friendly', 'Test', 'none', null, 'SRID=4326;POINT(120 14.01)', null, null, null, 'cafe', 'Carrier');

select ok(not has_function_privilege('anon',
  'public.nearby_pet_places(double precision,double precision,integer,text,boolean)', 'execute'),
  'Guests cannot run the radar');
select ok(not has_table_privilege('authenticated', 'public.pet_places', 'update'),
  'The directory is read-only');
set local role authenticated;
select results_eq(
  $$select name from public.nearby_pet_places(14,120,2000)$$,
  $$values ('A'), ('B'), ('C')$$, 'Nearest first');
select is((select count(*) from public.nearby_pet_places(14,120,100)), 1::bigint, 'Radius in meters');
select results_eq(
  $$select name from public.nearby_pet_places(14,120,2000,'vet',true)$$,
  $$values ('B')$$, 'Emergency only excludes on-call providers');
select is((select emergency_fee_php from public.nearby_pet_places(14,120,2000) where accepts_gcash),
  1250::numeric, 'Payment and PHP fees');
select is((select consultation_fee_php from public.nearby_pet_places(14,120,100)),
  0::numeric, 'Zero is a valid fee');
select is((select pet_rules from public.nearby_pet_places(14,120,2000,'pet_friendly') where spot_type = 'cafe'),
  'Carrier', 'Entry rules and category');
select throws_ok($$select * from public.nearby_pet_places(91,120)$$, '22023', null, 'Invalid latitude');
select throws_ok($$select * from public.nearby_pet_places(14,120,50001)$$, '22023', null, '50 km maximum');
select * from finish();
rollback;
