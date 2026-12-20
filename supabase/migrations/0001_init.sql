-- PropFlow — initial schema (PF-004)
-- Source of truth: docs/database.md
-- Applied via: supabase start + supabase db push (E-01, separate permission)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- campaigns
-- ---------------------------------------------------------------------------
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  property_name text not null,
  property_description text not null,
  price numeric(14,2) not null check (price >= 0),
  currency text not null default 'IDR' check (currency in ('IDR', 'USD')),
  location text not null,
  image_url text not null check (image_url like 'https:%'),
  generated_caption text null,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- leads
-- ---------------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id),
  name text not null,
  email text null,
  phone text not null,
  phone_normalized text not null,
  message text null,
  follow_up_status text not null default 'pending'
    check (follow_up_status in ('pending', 'processed', 'failed')),
  follow_up_message text null,
  created_at timestamptz not null default now(),
  constraint leads_campaign_phone_unique unique (campaign_id, phone_normalized)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists leads_campaign_id_idx on public.leads (campaign_id);
create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_follow_up_status_idx on public.leads (follow_up_status);

-- ---------------------------------------------------------------------------
-- RLS (D-24): deny-all defense in depth. Express is the primary authorizer.
-- ---------------------------------------------------------------------------
alter table public.campaigns enable row level security;
alter table public.leads enable row level security;

revoke all on table public.campaigns from anon, authenticated;
revoke all on table public.leads from anon, authenticated;
