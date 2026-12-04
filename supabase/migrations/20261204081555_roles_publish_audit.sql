-- Walle · role helpers, publishing and audit trail

-- ---------------------------------------------------------------------------
-- Role helpers: active profile + MFA (aal2) required
-- ---------------------------------------------------------------------------
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false)
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.is_active
    );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false)
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.is_active
        and p.role = 'admin'
    );
$$;

revoke execute on function public.is_staff() from public, anon;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Publish a content section: copy draft -> published (single transaction)
-- ---------------------------------------------------------------------------
create or replace function public.publish_content_section(p_page text, p_section text, p_locale text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_data jsonb;
begin
  if not public.is_staff() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select cs.data
    into v_data
    from public.content_sections cs
   where cs.page = p_page
     and cs.section = p_section
     and cs.locale = p_locale
     and cs.status = 'draft';

  if not found then
    raise exception 'draft not found' using errcode = 'P0002';
  end if;

  insert into public.content_sections (page, section, locale, status, data, updated_by)
  values (p_page, p_section, p_locale, 'published', v_data, (select auth.uid()))
  on conflict (page, section, locale, status)
  do update set data = excluded.data, updated_by = excluded.updated_by;
end;
$$;

revoke execute on function public.publish_content_section(text, text, text) from public, anon;
grant execute on function public.publish_content_section(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Audit trail. diff keeps only changed columns. Leads never log personal data:
-- INSERT is not audited (the server logs it), UPDATE logs only status/assigned_to,
-- DELETE logs only the id. Lead notes log only their lead id.
-- ---------------------------------------------------------------------------
create or replace function public.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_diff jsonb;
  v_id text;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    v_old := to_jsonb(old);
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    v_new := to_jsonb(new);
  end if;
  v_id := coalesce(v_new ->> 'id', v_old ->> 'id');

  if tg_table_name = 'leads' then
    if tg_op = 'INSERT' then
      return null;
    elsif tg_op = 'UPDATE' then
      select jsonb_object_agg(k, jsonb_build_object('old', v_old -> k, 'new', v_new -> k))
        into v_diff
        from unnest(array['status', 'assigned_to']) as k
       where (v_old -> k) is distinct from (v_new -> k);
      if v_diff is null then
        return null;
      end if;
    else
      v_diff := null;
    end if;
  elsif tg_table_name = 'lead_notes' then
    v_diff := jsonb_build_object('lead_id', coalesce(v_new -> 'lead_id', v_old -> 'lead_id'));
  elsif tg_op = 'INSERT' then
    v_diff := v_new - 'created_at' - 'updated_at';
  elsif tg_op = 'UPDATE' then
    select jsonb_object_agg(e.key, jsonb_build_object('old', v_old -> e.key, 'new', e.value))
      into v_diff
      from jsonb_each(v_new) as e
     where e.key not in ('updated_at', 'created_at')
       and (v_old -> e.key) is distinct from e.value;
    if v_diff is null then
      return null;
    end if;
  else
    v_diff := v_old - 'created_at' - 'updated_at';
  end if;

  insert into public.audit_log (actor, action, entity, entity_id, diff)
  values ((select auth.uid()), lower(tg_op), tg_table_name, v_id, v_diff);

  return null;
end;
$$;

revoke execute on function public.audit_row() from public, anon, authenticated;

create trigger audit_row after insert or update or delete on public.site_settings for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.private_settings for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.content_sections for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.faqs for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.posts for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.landing_pages for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.legal_documents for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.seo_pages for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.redirects for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.media for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.profiles for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.leads for each row execute function public.audit_row();
create trigger audit_row after insert or update or delete on public.lead_notes for each row execute function public.audit_row();
