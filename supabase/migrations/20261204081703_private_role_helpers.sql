-- Walle · advisor fix (lint 0029): no SECURITY DEFINER function stays callable
-- through the Data API. The role lookup moves to the unexposed `private` schema;
-- public.is_staff()/is_admin() keep their names for the RLS policies but become
-- SECURITY INVOKER wrappers, and publish_content_section runs as the caller so
-- RLS (staff-only writes on content_sections) applies on top of its own check.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Role of the caller when the profile is active and the session is MFA (aal2); null otherwise.
create or replace function private.current_staff_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
    and p.is_active
    and coalesce((select auth.jwt() ->> 'aal') = 'aal2', false);
$$;

revoke execute on function private.current_staff_role() from public, anon;
grant execute on function private.current_staff_role() to authenticated;

create or replace function public.is_staff()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.current_staff_role() is not null;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(private.current_staff_role() = 'admin', false);
$$;

alter function public.publish_content_section(text, text, text) security invoker;
