-- Walle · admin panel (phase 6)
-- 1. Staff can read every staff profile (names/emails of colleagues for lead notes,
--    assignment and the audit view). Non-staff sessions still see only their own row.
-- 2. publish_legal_document: retire the current version and insert the new one in a
--    single transaction (the partial unique index allows one current row per doc/locale).
--    SECURITY INVOKER: RLS (admin-only writes on legal_documents) applies on top of the
--    explicit is_admin() check, and the audit trigger records auth.uid().

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff()));

create or replace function public.publish_legal_document(
  p_doc_key text,
  p_locale text,
  p_version text,
  p_effective_date date,
  p_body_md text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.legal_documents
     set is_current = false,
         updated_by = (select auth.uid())
   where doc_key = p_doc_key
     and locale = p_locale
     and is_current;

  insert into public.legal_documents (doc_key, locale, version, effective_date, body_md, is_current, updated_by)
  values (p_doc_key, p_locale, p_version, p_effective_date, p_body_md, true, (select auth.uid()))
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.publish_legal_document(text, text, text, date, text) from public, anon;
grant execute on function public.publish_legal_document(text, text, text, date, text) to authenticated;
