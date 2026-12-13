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

select ok(not has_table_privilege('anon', 'public.pet_outings', 'select'), 'No guest reads');
select ok(not has_column_privilege('authenticated', 'public.pet_outings', 'pet_id', 'update'), 'Parent is immutable');
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';
insert into public.pet_outings (pet_id, custom_items, checked_items, tag_id)
values ('aaaaaaaa-0000-0000-0000-000000000001', array['Treats'], array['Updated Anti-Rabies','Treats'], 'A');
select is((select tag_id from public.pet_outings), 'A', 'Owner reads saved details');
update public.pet_outings set checked_items = '{}', revision = 2 where revision = 1;
select is((select cardinality(checked_items) from public.pet_outings), 0, 'Owner can reset checks');
select is((select custom_items from public.pet_outings), array['Treats'], 'Custom items survive reset');
select throws_ok($$update public.pet_outings set checked_items = array['Unknown']$$,
  '23514', null, 'Cannot check unknown items');
select throws_ok($$update public.pet_outings set medical_notes = repeat('x', 501)$$,
  '23514', null, 'Note limit enforced');
set local request.jwt.claim.sub = '20000000-0000-0000-0000-000000000002';
select is((select count(*) from public.pet_outings), 0::bigint, 'Cannot read another owner');
select throws_ok($$insert into public.pet_outings (pet_id)
  values ('aaaaaaaa-0000-0000-0000-000000000001')$$,
  '42501', null, 'Cannot insert for another owner');
insert into public.pet_outings (pet_id) values ('bbbbbbbb-0000-0000-0000-000000000002');
update public.pet_outings set tag_id = 'B';
select is((select tag_id from public.pet_outings), 'B', 'Second owner edits own card');
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';
select is((select tag_id from public.pet_outings), 'A', 'Other card remains unchanged');
delete from public.pets where id = 'aaaaaaaa-0000-0000-0000-000000000001';
reset role;
select is((select count(*) from public.pet_outings where pet_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 0::bigint, 'Pet deletion clears tools');
select * from finish();
rollback;
