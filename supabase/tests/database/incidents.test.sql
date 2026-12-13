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

select ok(not has_table_privilege('anon', 'public.health_records', 'select'), 'No guest reads');
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';
insert into public.health_records (pet_id, category, label, administered_on, next_due_on, notes, clinic, vet) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'incident', 'Scratch', '2025-01-02', '2025-01-04', 'Sample A', null, null),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'visit', 'Vet visit', '2025-01-03', '2025-01-06', 'Sample B', 'Test clinic', 'Vet A'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'visit', 'Grooming visit', '2025-01-05', null, 'Sample C', null, null);
select is((select count(*) from public.health_records), 3::bigint, 'Owner reads all events');
select is((select count(next_due_on) from public.health_records), 2::bigint, 'Follow-ups are optional');
select throws_ok($$update public.health_records set next_due_on = '2024-01-01'$$,
  '23514', null, 'Follow-up cannot precede the event');
select throws_ok($$update public.health_records set administered_on = '2999-01-01' where next_due_on is null$$,
  '23514', null, 'Future visits rejected');
select throws_ok($$update public.health_records set notes = '  '$$,
  '23514', null, 'Details required');
select throws_ok($$update public.health_records set label = 'Anti-Rabies'$$,
  '23514', null, 'Event labels are fixed');
select throws_ok($$update public.health_records set sticker_key = repeat('a', 64),
  sticker_path = '10000000-0000-0000-0000-000000000001/records/aaaaaaaa-0000-0000-0000-000000000001.enc'$$,
  '23514', null, 'No sticker proof on an event');
set local request.jwt.claim.sub = '20000000-0000-0000-0000-000000000002';
select is((select count(*) from public.health_records), 0::bigint, 'Second owner cannot read private events');
select throws_ok($$insert into public.health_records (pet_id, category, label, administered_on, notes)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'incident', 'Bite', '2025-01-01', 'Test')$$,
  '42501', null, 'Cannot add an incident for another owner');
delete from public.health_records;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';
select is((select count(*) from public.health_records), 3::bigint, 'Cannot delete another owner’s events');
update public.health_records set next_due_on = null where category = 'incident';
select is((select count(next_due_on) from public.health_records), 1::bigint, 'Owner clears only the chosen reminder');
select * from finish();
rollback;
