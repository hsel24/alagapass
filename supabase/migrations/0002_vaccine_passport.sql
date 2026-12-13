-- Preserve legacy preventive entries, including custom labels.
alter table public.health_records
  drop constraint health_records_category_check,
  add constraint health_records_category_check
    check (category in ('vaccine', 'deworming', 'tick_flea', 'preventive')),
  add column vet text,
  add column sticker_path text,
  add column sticker_key text,
  add constraint health_records_sticker_pair check (
    (sticker_path is null and sticker_key is null) or
    (sticker_path is not null and sticker_key is not null
      and sticker_path ~ '^[a-f0-9-]{36}/records/[a-f0-9-]{36}[.]enc$'
      and sticker_key ~ '^[0-9a-f]{64}$')
  );

-- Retain the original parent-owner RLS checks. Also bind proof paths to the caller.
create policy records_sticker_owner on public.health_records
  as restrictive for all to authenticated
  using (true)
  with check (sticker_path is null or split_part(sticker_path, '/', 1) = (select auth.uid())::text);

-- Public avatars remain images. The app encrypts each sticker before upload.
update storage.buckets
  set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/octet-stream']
  where id = 'pet-media';

alter policy pet_media_upload_own_folder on storage.objects
  with check (
    bucket_id = 'pet-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (
      ((storage.foldername(name))[2] = 'pets' and name ~* '/pets/[^/]+[.](jpe?g|png|webp)$')
      or ((storage.foldername(name))[2] = 'records'
        and name ~ '/records/[a-f0-9-]{36}[.]enc$')
    )
  );
