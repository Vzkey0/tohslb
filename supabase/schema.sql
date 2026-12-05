-- ============================================================================
-- Tower of Hell Skill Leaderboard (ToHSLB) — Supabase PostgreSQL Schema
-- Run this script once in Supabase SQL Editor when connecting your database.
-- ============================================================================

-- 1. Moderators table (controls who can edit the leaderboard via RLS)
create table if not exists public.moderators (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  display_name text not null,
  email text unique,
  discord_username text,
  role text not null check (role in ('owner', 'moderator')) default 'moderator',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Helper function: checks whether an email is an active authorized moderator
-- Called before sending an OTP/magic link so unauthorized emails are blocked immediately
create or replace function public.is_allowed_mod_email(check_email text)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.moderators m
    where m.active = true
      and m.email is not null
      and lower(trim(m.email)) = lower(trim(check_email))
  );
$$;

grant execute on function public.is_allowed_mod_email(text) to anon, authenticated;

-- Helper function: checks whether the current signed-in user is an active moderator
create or replace function public.is_active_moderator()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.moderators m
    where m.active = true
      and (
        m.user_id = auth.uid()
        or (m.email is not null and lower(trim(m.email)) = lower(trim(auth.jwt() ->> 'email')))
      )
  );
$$;

-- Helper function: checks whether the current signed-in user is an active owner
create or replace function public.is_active_owner()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.moderators m
    where m.active = true
      and m.role = 'owner'
      and (
        m.user_id = auth.uid()
        or (m.email is not null and lower(trim(m.email)) = lower(trim(auth.jwt() ->> 'email')))
      )
  );
$$;

-- 2. Players table
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  rank_no integer not null check (rank_no > 0),
  username text not null,
  tier text not null check (tier in ('Celestial', 'Mythical', 'Champion', 'Diamond', 'Gold', 'Silver', 'Bronze')),
  speed_sources text[] not null default '{}',
  device text not null default 'PC',
  country text not null,
  country_code text not null default 'UN',
  peak_no integer check (peak_no is null or peak_no > 0),
  rating numeric(4, 2) check (rating is null or (rating >= 0 and rating <= 10)),
  speed numeric(4, 2) check (speed is null or (speed >= 0 and speed <= 10)),
  consistency numeric(4, 2) check (consistency is null or (consistency >= 0 and consistency <= 10)),
  transitioning numeric(4, 2) check (transitioning is null or (transitioning >= 0 and transitioning <= 10)),
  notes text default '',
  updated_at timestamptz not null default now(),
  updated_by text default 'System'
);

create index if not exists idx_players_rank_no on public.players(rank_no asc);
create index if not exists idx_players_tier on public.players(tier);

-- 3. Rules sections table (ToHSLB Rules)
create table if not exists public.rule_sections (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 1,
  title text not null,
  body text not null,
  updated_at timestamptz not null default now()
);

-- 4. Site settings table (single row id = 1)
create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  site_title text not null default 'Tower of Hell Skill Leaderboard',
  short_title text not null default 'ToHSLB',
  discord_url text not null default 'https://discord.gg/XNh5ZbWSNE',
  announcement text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- 5. Audit log table (transparent history of moderator edits)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null check (action in ('create', 'update', 'delete', 'reorder', 'settings', 'rules', 'moderator')),
  target_name text not null,
  summary text not null,
  moderator_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);

-- ============================================================================
-- Row Level Security (RLS)
-- Public: read-only access to leaderboard, rules, settings, and changelog
-- Active Moderators: full write access to players, rules, settings, logs
-- Active Owners: full write access to moderators list
-- ============================================================================

alter table public.players enable row level security;
alter table public.rule_sections enable row level security;
alter table public.site_settings enable row level security;
alter table public.audit_logs enable row level security;
alter table public.moderators enable row level security;

-- Public reads
create policy "Public can read players" on public.players for select using (true);
create policy "Public can read rules" on public.rule_sections for select using (true);
create policy "Public can read settings" on public.site_settings for select using (true);
create policy "Public can read audit logs" on public.audit_logs for select using (true);
create policy "Moderators can read moderator list" on public.moderators for select using (public.is_active_moderator());

-- Moderator writes
create policy "Moderators manage players" on public.players for all
  using (public.is_active_moderator()) with check (public.is_active_moderator());

create policy "Moderators manage rules" on public.rule_sections for all
  using (public.is_active_moderator()) with check (public.is_active_moderator());

create policy "Moderators manage settings" on public.site_settings for all
  using (public.is_active_moderator()) with check (public.is_active_moderator());

create policy "Moderators write audit logs" on public.audit_logs for insert
  with check (public.is_active_moderator());

-- Owner manages moderators
create policy "Owners manage moderators" on public.moderators for all
  using (public.is_active_owner()) with check (public.is_active_owner());

-- ============================================================================
-- Enable Supabase Realtime so published changes appear live for all visitors
-- ============================================================================
do $$
begin
  alter publication supabase_realtime add table public.players;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.rule_sections;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.site_settings;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.audit_logs;
exception when duplicate_object then null;
end $$;
