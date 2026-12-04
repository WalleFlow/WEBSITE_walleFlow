-- Walle · core schema (docs/04-admin-cms.md, docs/plans/fase-02.md)
-- Conventions: uuid ids, created_at/updated_at with trigger, locale in ('en','es'),
-- updated_by -> auth.users. RLS policies live in the next migration.

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at current
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Staff profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null check (char_length(email) <= 320),
  full_name text check (char_length(full_name) <= 200),
  role text not null default 'editor' check (role in ('admin', 'editor')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Single-row settings (public and private)
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.private_settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Editable content
-- ---------------------------------------------------------------------------
create table public.content_sections (
  id uuid primary key default gen_random_uuid(),
  page text not null check (page ~ '^[a-z0-9-]{1,64}$'),
  section text not null check (section ~ '^[A-Za-z0-9-]{1,64}$'),
  locale text not null check (locale in ('en', 'es')),
  status text not null default 'draft' check (status in ('draft', 'published')),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page, section, locale, status)
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  translation_key text not null check (char_length(translation_key) between 1 and 100),
  locale text not null check (locale in ('en', 'es')),
  question text not null check (char_length(question) between 1 and 300),
  answer_md text not null check (char_length(answer_md) between 1 and 5000),
  sort integer not null default 0,
  is_published boolean not null default false,
  show_on_home boolean not null default false,
  pages text[] not null default '{}',
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (translation_key, locale)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  translation_key text not null check (char_length(translation_key) between 1 and 100),
  locale text not null check (locale in ('en', 'es')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null check (char_length(title) between 1 and 200),
  excerpt text not null default '' check (char_length(excerpt) <= 500),
  body_md text not null default '' check (char_length(body_md) <= 100000),
  cover_path text,
  cover_alt text,
  tags text[] not null default '{}',
  author_name text not null default 'Walle',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  published_at timestamptz,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 200),
  og_image_path text,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (locale, slug),
  unique (translation_key, locale),
  check (status = 'draft' or published_at is not null)
);

create table public.landing_pages (
  id uuid primary key default gen_random_uuid(),
  translation_key text not null check (char_length(translation_key) between 1 and 100),
  locale text not null check (locale in ('en', 'es')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  internal_name text not null check (char_length(internal_name) between 1 and 200),
  vertical text,
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  headline_variants jsonb not null default '[]'::jsonb check (jsonb_typeof(headline_variants) = 'array'),
  form_variant text not null default 'default',
  is_published boolean not null default false,
  noindex boolean not null default true,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (locale, slug)
);

create table public.legal_documents (
  id uuid primary key default gen_random_uuid(),
  doc_key text not null check (doc_key in ('terms', 'privacy', 'cookies', 'acceptable-use', 'disclosures')),
  locale text not null check (locale in ('en', 'es')),
  version text not null check (char_length(version) between 1 and 20),
  effective_date date not null,
  body_md text not null check (char_length(body_md) between 1 and 200000),
  is_current boolean not null default false,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (doc_key, locale, version)
);

-- Only one current version per document and language.
create unique index legal_documents_current_uidx
  on public.legal_documents (doc_key, locale)
  where is_current;

create table public.seo_pages (
  id uuid primary key default gen_random_uuid(),
  route_key text not null check (char_length(route_key) between 1 and 100),
  locale text not null check (locale in ('en', 'es')),
  title text not null check (char_length(title) between 1 and 70),
  description text not null check (char_length(description) between 1 and 200),
  og_image_path text,
  noindex boolean not null default false,
  canonical text,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (route_key, locale)
);

create table public.redirects (
  id uuid primary key default gen_random_uuid(),
  source text not null unique check (source ~ '^/'),
  destination text not null check (char_length(destination) between 1 and 2000),
  permanent boolean not null default true,
  is_active boolean not null default true,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  alt_en text not null default '',
  alt_es text not null default '',
  width integer check (width > 0),
  height integer check (height > 0),
  mime text not null check (mime in ('image/png', 'image/jpeg', 'image/webp', 'image/avif')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Leads (written only by the server with the secret key)
-- ---------------------------------------------------------------------------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 320),
  phone text check (char_length(phone) <= 32),
  company text not null check (char_length(company) between 1 and 120),
  business_type text not null check (char_length(business_type) <= 64),
  monthly_volume text not null check (char_length(monthly_volume) <= 64),
  message text check (char_length(message) <= 2000),
  locale text not null check (locale in ('en', 'es')),
  source_path text check (char_length(source_path) <= 2000),
  landing_slug text check (char_length(landing_slug) <= 120),
  utm_source text check (char_length(utm_source) <= 200),
  utm_medium text check (char_length(utm_medium) <= 200),
  utm_campaign text check (char_length(utm_campaign) <= 200),
  utm_term text check (char_length(utm_term) <= 200),
  utm_content text check (char_length(utm_content) <= 200),
  gclid text check (char_length(gclid) <= 500),
  gbraid text check (char_length(gbraid) <= 500),
  wbraid text check (char_length(wbraid) <= 500),
  fbclid text check (char_length(fbclid) <= 500),
  fbc text check (char_length(fbc) <= 500),
  fbp text check (char_length(fbp) <= 500),
  ttclid text check (char_length(ttclid) <= 500),
  li_fat_id text check (char_length(li_fat_id) <= 500),
  referrer text check (char_length(referrer) <= 2000),
  consent_privacy boolean not null,
  consent_marketing boolean not null default false,
  consent_state jsonb,
  ip_hash text check (char_length(ip_hash) <= 128),
  user_agent text check (char_length(user_agent) <= 512),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'qualified', 'won', 'lost', 'spam')),
  assigned_to uuid references public.profiles (id) on delete set null,
  event_id text unique check (char_length(event_id) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lead_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  author uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Operational tables
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  entity text not null,
  entity_id text,
  diff jsonb,
  created_at timestamptz not null default now()
);

create table public.rate_limit_hits (
  id bigint generated always as identity primary key,
  key text not null check (char_length(key) <= 200),
  created_at timestamptz not null default now()
);

create table public.heartbeat (
  id bigserial primary key,
  pinged_at timestamptz not null default now(),
  source text not null default 'vercel-cron' check (char_length(source) <= 64)
);

-- ---------------------------------------------------------------------------
-- Indexes: every foreign key plus the usual filters
-- ---------------------------------------------------------------------------
create index site_settings_updated_by_idx on public.site_settings (updated_by);
create index private_settings_updated_by_idx on public.private_settings (updated_by);
create index content_sections_updated_by_idx on public.content_sections (updated_by);
create index faqs_updated_by_idx on public.faqs (updated_by);
create index posts_updated_by_idx on public.posts (updated_by);
create index landing_pages_updated_by_idx on public.landing_pages (updated_by);
create index legal_documents_updated_by_idx on public.legal_documents (updated_by);
create index seo_pages_updated_by_idx on public.seo_pages (updated_by);
create index redirects_updated_by_idx on public.redirects (updated_by);
create index media_updated_by_idx on public.media (updated_by);
create index leads_assigned_to_idx on public.leads (assigned_to);
create index lead_notes_lead_id_idx on public.lead_notes (lead_id);
create index lead_notes_author_idx on public.lead_notes (author);

create index faqs_locale_sort_idx on public.faqs (locale, sort) where is_published;
create index posts_locale_published_idx on public.posts (locale, published_at desc) where status = 'published';
create index leads_created_at_idx on public.leads (created_at desc);
create index leads_status_created_at_idx on public.leads (status, created_at);
create index audit_log_created_at_idx on public.audit_log (created_at desc);
create index audit_log_entity_idx on public.audit_log (entity, entity_id);
create index rate_limit_hits_key_created_at_idx on public.rate_limit_hits (key, created_at);
create index rate_limit_hits_created_at_idx on public.rate_limit_hits (created_at);
create index heartbeat_pinged_at_idx on public.heartbeat (pinged_at);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create trigger set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.site_settings for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.private_settings for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.content_sections for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.faqs for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.posts for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.landing_pages for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.legal_documents for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.seo_pages for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.redirects for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.media for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.leads for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.lead_notes for each row execute function public.set_updated_at();
