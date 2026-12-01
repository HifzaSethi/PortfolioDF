-- Digital Field. (DF.) Admin CMS Schema, RLS Policies, and Storage Setup
-- Run this script once in the Supabase Dashboard -> SQL Editor.

-- 1. Admin allowlist table (managed manually by the project owner in Supabase)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

drop policy if exists "Authenticated user can inspect own admin record" on public.admins;
create policy "Authenticated user can inspect own admin record"
  on public.admins
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Prevent client-side writes to public.admins; manage admins only via Supabase SQL Editor / Dashboard
revoke insert, update, delete on public.admins from anon, authenticated;
grant select on public.admins to authenticated;

-- 2. Security-definer authorization helper
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins
    where user_id = auth.uid()
  )
  or coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 3. Audit trigger helper (sets updated_at and authenticated updated_by server-side)
create or replace function public.df_touch_audit_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then
    new.updated_by := coalesce(nullif(auth.jwt() ->> 'email', ''), auth.uid()::text);
  end if;
  return new;
end;
$$;

-- 4. Site Content table (key, JSON value, draft/published status, audit fields)
create table if not exists public.site_content (
  id uuid primary key default gen_random_uuid(),
  key text not null check (key in (
    'site_settings',
    'performance_marketing',
    'search_intelligence',
    'studio',
    'industries'
  )),
  value jsonb not null,
  status text not null check (status in ('draft', 'published')) default 'published',
  updated_at timestamptz not null default now(),
  updated_by text,
  constraint site_content_key_status_unique unique (key, status)
);

alter table public.site_content enable row level security;

drop trigger if exists trg_site_content_audit on public.site_content;
create trigger trg_site_content_audit
  before insert or update on public.site_content
  for each row
  execute function public.df_touch_audit_fields();

drop policy if exists "Public can read published site_content" on public.site_content;
create policy "Public can read published site_content"
  on public.site_content
  for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "Admins can insert site_content" on public.site_content;
create policy "Admins can insert site_content"
  on public.site_content
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update site_content" on public.site_content;
create policy "Admins can update site_content"
  on public.site_content
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete site_content" on public.site_content;
create policy "Admins can delete site_content"
  on public.site_content
  for delete
  to authenticated
  using (public.is_admin());

grant select, insert, update, delete on public.site_content to authenticated;
grant select on public.site_content to anon;

-- 5. Portfolio Items table (Selected Work on DF. Studio)
create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 160),
  client text not null default '' check (char_length(client) <= 160),
  discipline text not null check (char_length(trim(discipline)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 2000),
  image_path text not null default '' check (char_length(image_path) <= 500),
  external_url text check (
    external_url is null
    or external_url = ''
    or external_url ~* '^https?://'
  ),
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text
);

alter table public.portfolio_items enable row level security;

drop trigger if exists trg_portfolio_items_audit on public.portfolio_items;
create trigger trg_portfolio_items_audit
  before insert or update on public.portfolio_items
  for each row
  execute function public.df_touch_audit_fields();

drop policy if exists "Public can read published portfolio_items" on public.portfolio_items;
create policy "Public can read published portfolio_items"
  on public.portfolio_items
  for select
  to anon, authenticated
  using (published = true or public.is_admin());

drop policy if exists "Admins can insert portfolio_items" on public.portfolio_items;
create policy "Admins can insert portfolio_items"
  on public.portfolio_items
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update portfolio_items" on public.portfolio_items;
create policy "Admins can update portfolio_items"
  on public.portfolio_items
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete portfolio_items" on public.portfolio_items;
create policy "Admins can delete portfolio_items"
  on public.portfolio_items
  for delete
  to authenticated
  using (public.is_admin());

grant select, insert, update, delete on public.portfolio_items to authenticated;
grant select on public.portfolio_items to anon;

-- 6. Storage Bucket for Portfolio Media (public read, admin-only write, 5 MB max, JPEG/PNG/WebP only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio media" on storage.objects;
create policy "Public can view portfolio media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'portfolio-media');

drop policy if exists "Admins can upload portfolio media" on storage.objects;
create policy "Admins can upload portfolio media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'portfolio-media' and public.is_admin());

drop policy if exists "Admins can update portfolio media" on storage.objects;
create policy "Admins can update portfolio media"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'portfolio-media' and public.is_admin())
  with check (bucket_id = 'portfolio-media' and public.is_admin());

drop policy if exists "Admins can delete portfolio media" on storage.objects;
create policy "Admins can delete portfolio media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'portfolio-media' and public.is_admin());

-- ============================================================================
-- 7. AI Chatbot Configuration, Encrypted Keys, Knowledge, Limits, Usage & Logs
-- IMPORTANT: All tables below have Row Level Security (RLS) enabled with NO
-- policies for `anon` or `authenticated` (deny-all for browser clients).
-- All reads and writes go strictly through Supabase Edge Functions (`chat` and
-- `chat-admin`) running with the server-side service-role client.
-- ============================================================================

-- 7a. Single-row Chatbot Settings (default mode = 'off')
create table if not exists public.chat_settings (
  id integer primary key default 1 check (id = 1),
  mode text not null default 'off' check (mode in ('off', 'admin_preview', 'public')),
  active_provider text not null default '',
  active_model text not null default '',
  fallback_provider text,
  fallback_model text,
  temperature numeric not null default 0.3 check (temperature >= 0 and temperature <= 1.5),
  max_output_tokens integer not null default 500 check (max_output_tokens between 64 and 4096),
  max_history_messages integer not null default 12 check (max_history_messages between 2 and 30),
  max_input_chars integer not null default 600 check (max_input_chars between 100 and 2000),
  assistant_name text not null default 'Digital Field. Assistant',
  welcome_message text not null default 'Ask about Digital Field.''s Intelligence Framework, five practices, DF. Studio, or hospitality capabilities.',
  suggested_questions jsonb not null default '["What does Search Intelligence include?","How do you work with hotels and resorts?","What is the difference between AEO, GEO and AIO?","What does DF. Studio do?","What is the DF. Intelligence Framework?","How do I get started?"]'::jsonb,
  disclaimer text not null default 'AI assistant. Answers are based on Digital Field.''s published information. For proposals and pricing, contact the team.',
  tone_notes text not null default '' check (char_length(tone_notes) <= 500),
  handoff_path text not null default '/contact',
  rate_limit_per_10min integer not null default 20 check (rate_limit_per_10min between 1 and 200),
  daily_ip_cap integer not null default 100 check (daily_ip_cap between 1 and 2000),
  global_daily_cap integer not null default 2000 check (global_daily_cap between 1 and 100000),
  logging_mode text not null default 'off' check (logging_mode in ('off', 'metadata', 'full')),
  log_retention_days integer not null default 30 check (log_retention_days between 1 and 365),
  updated_at timestamptz not null default now(),
  updated_by text
);

alter table public.chat_settings enable row level security;
revoke all on public.chat_settings from public, anon, authenticated;
grant all on public.chat_settings to service_role;

insert into public.chat_settings (id, mode)
values (1, 'off')
on conflict (id) do nothing;

-- 7b. Provider Configurations & Encrypted API Keys (AES-256-GCM ciphertext only)
create table if not exists public.chat_provider_configs (
  provider_id text primary key,
  custom_label text,
  enabled boolean not null default false,
  model text not null default '',
  base_url text,
  key_iv text,
  key_ciphertext text,
  key_version integer not null default 1,
  key_last4 text,
  status text not null default 'unconfigured' check (status in ('unconfigured', 'configured', 'ok', 'needs_attention')),
  consecutive_auth_errors integer not null default 0,
  last_test_at timestamptz,
  last_test_ok boolean,
  last_test_message text,
  last_test_latency_ms integer,
  price_input_per_mtok numeric check (price_input_per_mtok is null or price_input_per_mtok >= 0),
  price_output_per_mtok numeric check (price_output_per_mtok is null or price_output_per_mtok >= 0),
  updated_at timestamptz not null default now(),
  updated_by text
);

alter table public.chat_provider_configs enable row level security;
revoke all on public.chat_provider_configs from public, anon, authenticated;
grant all on public.chat_provider_configs to service_role;

-- 7c. Knowledge Base (Draft / Published versions)
create table if not exists public.chat_knowledge (
  id uuid primary key default gen_random_uuid(),
  status text not null check (status in ('draft', 'published')),
  title text not null default 'Digital Field. Public Knowledge Base',
  content text not null,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  updated_by text
);

create index if not exists idx_chat_knowledge_status_version
  on public.chat_knowledge (status, version desc, updated_at desc);

alter table public.chat_knowledge enable row level security;
revoke all on public.chat_knowledge from public, anon, authenticated;
grant all on public.chat_knowledge to service_role;

-- 7d. Hashed-IP Rate Events (never stores raw IPs; rows > 2 days purged automatically)
create table if not exists public.chat_rate_events (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_rate_events_ip_created
  on public.chat_rate_events (ip_hash, created_at desc);

create index if not exists idx_chat_rate_events_created
  on public.chat_rate_events (created_at);

alter table public.chat_rate_events enable row level security;
revoke all on public.chat_rate_events from public, anon, authenticated;
grant all on public.chat_rate_events to service_role;

-- 7e. Daily Aggregated Usage & Token Counters
create table if not exists public.chat_usage_daily (
  id bigint generated always as identity primary key,
  day date not null default current_date,
  provider text not null,
  model text not null,
  requests integer not null default 0,
  errors integer not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  constraint chat_usage_daily_unique unique (day, provider, model)
);

create index if not exists idx_chat_usage_daily_day
  on public.chat_usage_daily (day desc);

alter table public.chat_usage_daily enable row level security;
revoke all on public.chat_usage_daily from public, anon, authenticated;
grant all on public.chat_usage_daily to service_role;

create or replace function public.increment_chat_usage_daily(
  p_day date,
  p_provider text,
  p_model text,
  p_requests integer default 1,
  p_errors integer default 0,
  p_input_tokens bigint default 0,
  p_output_tokens bigint default 0
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.chat_usage_daily (
    day, provider, model, requests, errors, input_tokens, output_tokens
  )
  values (
    coalesce(p_day, current_date),
    coalesce(nullif(trim(p_provider), ''), 'unknown'),
    coalesce(nullif(trim(p_model), ''), 'unknown'),
    greatest(coalesce(p_requests, 0), 0),
    greatest(coalesce(p_errors, 0), 0),
    greatest(coalesce(p_input_tokens, 0), 0),
    greatest(coalesce(p_output_tokens, 0), 0)
  )
  on conflict (day, provider, model) do update
    set requests = public.chat_usage_daily.requests + greatest(coalesce(p_requests, 0), 0),
        errors = public.chat_usage_daily.errors + greatest(coalesce(p_errors, 0), 0),
        input_tokens = public.chat_usage_daily.input_tokens + greatest(coalesce(p_input_tokens, 0), 0),
        output_tokens = public.chat_usage_daily.output_tokens + greatest(coalesce(p_output_tokens, 0), 0);
end;
$$;

revoke all on function public.increment_chat_usage_daily(date, text, text, integer, integer, bigint, bigint) from public, anon, authenticated;
grant execute on function public.increment_chat_usage_daily(date, text, text, integer, integer, bigint, bigint) to service_role;

-- 7f. Optional Chat Logs (off by default; metadata omits text; full stores text & respects retention)
create table if not exists public.chat_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  provider text not null,
  model text not null default '',
  status text not null default 'ok',
  latency_ms integer,
  input_tokens integer,
  output_tokens integer,
  ip_hash text,
  question text,
  answer text
);

-- Idempotent upgrades in case an earlier starter table exists
alter table public.chat_logs add column if not exists model text not null default '';
alter table public.chat_logs add column if not exists latency_ms integer;
alter table public.chat_logs add column if not exists input_tokens integer;
alter table public.chat_logs add column if not exists output_tokens integer;
alter table public.chat_logs alter column ip_hash drop not null;
alter table public.chat_logs alter column question drop not null;
alter table public.chat_logs alter column answer drop not null;

create index if not exists idx_chat_logs_created_at
  on public.chat_logs (created_at desc);

alter table public.chat_logs enable row level security;
revoke all on public.chat_logs from public, anon, authenticated;
grant select, insert, delete on public.chat_logs to service_role;

-- 7g. Cleanup helper for rate events (> 2 days) and expired chat logs
create or replace function public.cleanup_chat_housekeeping(
  p_retention_days integer default 30
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_retention_days, 30), 365));
begin
  delete from public.chat_rate_events
   where created_at < now() - interval '2 days';

  delete from public.chat_logs
   where created_at < now() - make_interval(days => v_days);
end;
$$;

revoke all on function public.cleanup_chat_housekeeping(integer) from public, anon, authenticated;
grant execute on function public.cleanup_chat_housekeeping(integer) to service_role;
