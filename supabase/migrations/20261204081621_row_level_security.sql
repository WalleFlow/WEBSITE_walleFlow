-- Walle · Row Level Security (docs/04 RLS table). One permissive policy per
-- role and action; helpers wrapped in (select ...) so they run once per query.

alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.private_settings enable row level security;
alter table public.content_sections enable row level security;
alter table public.faqs enable row level security;
alter table public.posts enable row level security;
alter table public.landing_pages enable row level security;
alter table public.legal_documents enable row level security;
alter table public.seo_pages enable row level security;
alter table public.redirects enable row level security;
alter table public.media enable row level security;
alter table public.leads enable row level security;
alter table public.lead_notes enable row level security;
alter table public.audit_log enable row level security;
alter table public.rate_limit_hits enable row level security;
alter table public.heartbeat enable row level security;

-- ---------------------------------------------------------------------------
-- Table privileges (defense in depth on top of RLS).
-- anon: SELECT only, and only on tables with public content.
-- authenticated: no TRUNCATE/REFERENCES/TRIGGER (TRUNCATE bypasses RLS).
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on
  public.site_settings,
  public.content_sections,
  public.faqs,
  public.posts,
  public.landing_pages,
  public.legal_documents,
  public.seo_pages,
  public.redirects,
  public.media
to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;

-- ---------------------------------------------------------------------------
-- profiles: own row for any signed-in user; full CRUD for admins
-- ---------------------------------------------------------------------------
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_insert on public.profiles for insert to authenticated
  with check ((select public.is_admin()));
create policy profiles_update on public.profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy profiles_delete on public.profiles for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- site_settings: public read; admin update
-- ---------------------------------------------------------------------------
create policy site_settings_select on public.site_settings for select to anon, authenticated
  using (true);
create policy site_settings_update on public.site_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- private_settings: staff read; admin update; never anon
-- ---------------------------------------------------------------------------
create policy private_settings_select on public.private_settings for select to authenticated
  using ((select public.is_staff()));
create policy private_settings_update on public.private_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- content_sections: published rows public; staff CRUD
-- ---------------------------------------------------------------------------
create policy content_sections_select_anon on public.content_sections for select to anon
  using (status = 'published');
create policy content_sections_select_auth on public.content_sections for select to authenticated
  using (status = 'published' or (select public.is_staff()));
create policy content_sections_insert on public.content_sections for insert to authenticated
  with check ((select public.is_staff()));
create policy content_sections_update on public.content_sections for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy content_sections_delete on public.content_sections for delete to authenticated
  using ((select public.is_staff()));

-- ---------------------------------------------------------------------------
-- faqs: published rows public; staff CRUD
-- ---------------------------------------------------------------------------
create policy faqs_select_anon on public.faqs for select to anon
  using (is_published);
create policy faqs_select_auth on public.faqs for select to authenticated
  using (is_published or (select public.is_staff()));
create policy faqs_insert on public.faqs for insert to authenticated
  with check ((select public.is_staff()));
create policy faqs_update on public.faqs for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy faqs_delete on public.faqs for delete to authenticated
  using ((select public.is_staff()));

-- ---------------------------------------------------------------------------
-- landing_pages: published rows public; staff CRUD
-- ---------------------------------------------------------------------------
create policy landing_pages_select_anon on public.landing_pages for select to anon
  using (is_published);
create policy landing_pages_select_auth on public.landing_pages for select to authenticated
  using (is_published or (select public.is_staff()));
create policy landing_pages_insert on public.landing_pages for insert to authenticated
  with check ((select public.is_staff()));
create policy landing_pages_update on public.landing_pages for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy landing_pages_delete on public.landing_pages for delete to authenticated
  using ((select public.is_staff()));

-- ---------------------------------------------------------------------------
-- posts: published and due rows public; staff CRUD
-- ---------------------------------------------------------------------------
create policy posts_select_anon on public.posts for select to anon
  using (status = 'published' and published_at <= now());
create policy posts_select_auth on public.posts for select to authenticated
  using ((status = 'published' and published_at <= now()) or (select public.is_staff()));
create policy posts_insert on public.posts for insert to authenticated
  with check ((select public.is_staff()));
create policy posts_update on public.posts for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy posts_delete on public.posts for delete to authenticated
  using ((select public.is_staff()));

-- ---------------------------------------------------------------------------
-- legal_documents: current version public; staff read all; admin CRUD
-- ---------------------------------------------------------------------------
create policy legal_documents_select_anon on public.legal_documents for select to anon
  using (is_current);
create policy legal_documents_select_auth on public.legal_documents for select to authenticated
  using (is_current or (select public.is_staff()));
create policy legal_documents_insert on public.legal_documents for insert to authenticated
  with check ((select public.is_admin()));
create policy legal_documents_update on public.legal_documents for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy legal_documents_delete on public.legal_documents for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- seo_pages, redirects, media: public read; staff CRUD
-- ---------------------------------------------------------------------------
create policy seo_pages_select on public.seo_pages for select to anon, authenticated
  using (true);
create policy seo_pages_insert on public.seo_pages for insert to authenticated
  with check ((select public.is_staff()));
create policy seo_pages_update on public.seo_pages for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy seo_pages_delete on public.seo_pages for delete to authenticated
  using ((select public.is_staff()));

create policy redirects_select on public.redirects for select to anon, authenticated
  using (true);
create policy redirects_insert on public.redirects for insert to authenticated
  with check ((select public.is_staff()));
create policy redirects_update on public.redirects for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy redirects_delete on public.redirects for delete to authenticated
  using ((select public.is_staff()));

create policy media_select on public.media for select to anon, authenticated
  using (true);
create policy media_insert on public.media for insert to authenticated
  with check ((select public.is_staff()));
create policy media_update on public.media for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy media_delete on public.media for delete to authenticated
  using ((select public.is_staff()));

-- ---------------------------------------------------------------------------
-- leads: no anon access (the server inserts with the secret key);
-- staff read/update; admin delete
-- ---------------------------------------------------------------------------
create policy leads_select on public.leads for select to authenticated
  using ((select public.is_staff()));
create policy leads_update on public.leads for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy leads_delete on public.leads for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- lead_notes: staff read/add (as themselves)/update; admin delete
-- ---------------------------------------------------------------------------
create policy lead_notes_select on public.lead_notes for select to authenticated
  using ((select public.is_staff()));
create policy lead_notes_insert on public.lead_notes for insert to authenticated
  with check ((select public.is_staff()) and author = (select auth.uid()));
create policy lead_notes_update on public.lead_notes for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy lead_notes_delete on public.lead_notes for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- audit_log, rate_limit_hits, heartbeat: admin read only
-- (writes come from triggers or from the server with the secret key)
-- ---------------------------------------------------------------------------
create policy audit_log_select on public.audit_log for select to authenticated
  using ((select public.is_admin()));
create policy rate_limit_hits_select on public.rate_limit_hits for select to authenticated
  using ((select public.is_admin()));
create policy heartbeat_select on public.heartbeat for select to authenticated
  using ((select public.is_admin()));
