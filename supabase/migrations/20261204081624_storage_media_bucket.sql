-- Walle · Storage bucket for media (docs/04): public read through public URLs,
-- 5 MB, raster images only; only staff can list or write objects.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy media_objects_select on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.is_staff()));
create policy media_objects_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_staff()));
create policy media_objects_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select public.is_staff()))
  with check (bucket_id = 'media' and (select public.is_staff()));
create policy media_objects_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.is_staff()));
