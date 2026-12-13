begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(12);

insert into auth.users(id) values
  ('10000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000002');
insert into public.pets(id, owner_id, name, species) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'A', 'Dog'),
  ('bbbbbbbb-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'B', 'Cat');

select ok(not has_table_privilege('anon', 'public.pet_wellness', 'select'), 'No guest access');
select ok(not has_table_privilege('authenticated', 'public.pet_wellness', 'update'), 'No updates');
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';
insert into public.pet_wellness(pet_id, logged_on, kind, weight_g)
values ('aaaaaaaa-0000-0000-0000-000000000001', '2025-01-01', 'weight', 8020);
select is((select weight_g from public.pet_wellness), 8020, 'Owner reads own weight');
select throws_ok($$insert into public.pet_wellness(pet_id, logged_on, kind, weight_g)
  values ('aaaaaaaa-0000-0000-0000-000000000001', '2025-01-01', 'weight', 0)$$,
  '23514', null, 'Reject zero weight');
select throws_ok($$insert into public.pet_wellness(pet_id, logged_on, kind, amount_centavos)
  values ('aaaaaaaa-0000-0000-0000-000000000001', '2025-01-01', 'expense', 500)$$,
  '23514', null, 'Reject expenses without category');
select throws_ok($$insert into public.pet_wellness(pet_id, logged_on, kind, weight_g, amount_centavos)
  values ('aaaaaaaa-0000-0000-0000-000000000001', '2025-01-01', 'weight', 4200, 500)$$,
  '23514', null, 'Reject mixed entry');
select throws_ok($$insert into public.pet_wellness(pet_id, logged_on, kind, weight_g)
  values ('aaaaaaaa-0000-0000-0000-000000000001', '2999-01-01', 'weight', 5000)$$,
  '23514', null, 'Reject future date');

set local request.jwt.claim.sub = '20000000-0000-0000-0000-000000000002';
select is((select count(*) from public.pet_wellness), 0::bigint, 'Second owner cannot read first pet');
select throws_ok($$insert into public.pet_wellness(pet_id, logged_on, kind, weight_g)
  values ('aaaaaaaa-0000-0000-0000-000000000001', '2025-01-01', 'weight', 5000)$$,
  '42501', null, 'Cannot write for another owner');
insert into public.pet_wellness(pet_id, logged_on, kind, category, amount_centavos, note)
values ('bbbbbbbb-0000-0000-0000-000000000002', '2025-01-01', 'expense', 'Food', 9999, 'Sample');
select is((select amount_centavos from public.pet_wellness), 9999, 'Second owner reads own expense');
delete from public.pet_wellness;
reset role;
select is((select weight_g from public.pet_wellness), 8020, 'Only own rows deleted');
delete from public.pets where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select is((select count(*) from public.pet_wellness), 0::bigint, 'Deleting parent clears wellness');
select * from finish();
rollback;
