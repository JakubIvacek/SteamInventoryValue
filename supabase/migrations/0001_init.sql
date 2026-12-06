-- SteamInventoryValue — initial schema.
-- Safe for `supabase db push`: contains no secrets and no cron schedules (see supabase/manual/cron.sql.example).

create extension if not exists pg_cron;   -- enable in Dashboard -> Integrations if this fails
create extension if not exists pg_net;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Prices: one row per (game, name, variant). Base currency EUR, integer cents.
create table public.prices (
  appid            int    not null,
  market_hash_name text   not null,
  variant          text   not null default '',   -- Skinport `version`, '' when null
  price_cents      int,                          -- chosen price (suggested -> median -> min); null = no usable price
  suggested_cents  int,
  min_cents        int,
  median_cents     int,
  quantity         int    not null default 0,    -- Skinport listings count
  source           text   not null default 'skinport',
  updated_at       timestamptz not null default now(),
  primary key (appid, market_hash_name, variant)
);
-- The PK index already covers (appid, market_hash_name) prefix lookups.
create index prices_appid_updated_idx on public.prices (appid, updated_at);

-- One row per appid: freshness for "updated X ago".
create table public.price_sources (
  appid           int primary key,
  source          text not null,
  last_success_at timestamptz,
  last_attempt_at timestamptz,
  item_count      int,
  last_error      text
);

-- Base is always EUR.
create table public.fx_rates (
  quote      text primary key check (quote in ('USD', 'GBP')),
  rate       numeric(12, 6) not null,
  rate_date  date not null,
  fetched_at timestamptz not null default now()
);

-- Generic server cache (inventory groupings, vanity, public profiles, steam:cooldown).
-- Inventory entries hold the COMPACT RAW GROUPING only (never priced data); see shared/apiTypes.ts.
create table public.api_cache (
  key         text primary key,
  value       jsonb not null,
  expires_at  timestamptz not null,   -- "fresh until"
  stale_until timestamptz not null,   -- kept for stale fallback until this time
  bytes       int not null default 0, -- octet_length of value at write time (for size caps)
  created_at  timestamptz not null default now()
);
create index api_cache_stale_until_idx on public.api_cache (stale_until);
create index api_cache_created_at_idx  on public.api_cache (created_at);

create table public.rate_limits (
  key          text not null,
  window_start timestamptz not null,
  hits         int not null default 0,
  primary key (key, window_start)
);
create index rate_limits_window_idx on public.rate_limits (window_start);

-- ---------------------------------------------------------------------------
-- Row level security
-- Enabled everywhere. Public SELECT only on prices, price_sources, fx_rates.
-- api_cache / rate_limits have no policies: only the service role (bypasses RLS) can touch them.
-- ---------------------------------------------------------------------------

alter table public.prices        enable row level security;
alter table public.price_sources enable row level security;
alter table public.fx_rates      enable row level security;
alter table public.api_cache     enable row level security;
alter table public.rate_limits   enable row level security;

create policy prices_read on public.prices
  for select to anon, authenticated using (true);
create policy price_sources_read on public.price_sources
  for select to anon, authenticated using (true);
create policy fx_rates_read on public.fx_rates
  for select to anon, authenticated using (true);

-- Defence in depth: table-level privileges mirror the policies.
revoke all on public.api_cache, public.rate_limits from anon, authenticated;
revoke insert, update, delete, truncate on public.prices, public.price_sources, public.fx_rates from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Functions
-- Postgres grants EXECUTE to PUBLIC by default and `alter default privileges` does not remove that, so every
-- function below carries its own authoritative revoke/grant pair. Later migrations must do the same.
-- ---------------------------------------------------------------------------

-- Prices for a set of names (POST body avoids URL-length limits). Returns ONE jsonb array so PostgREST
-- max_rows (default 1000) cannot truncate it. Callers chunk names to <= 2000 per call.
create or replace function public.get_prices(p_appid int, p_names text[])
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(
    jsonb_agg(jsonb_build_object(
      'n', market_hash_name, 'v', variant, 'p', price_cents, 'q', quantity, 'u', updated_at)),
    '[]'::jsonb)
  from public.prices
  where appid = p_appid and market_hash_name = any(p_names)
$$;
revoke execute on function public.get_prices(int, text[]) from public, anon, authenticated;
grant  execute on function public.get_prices(int, text[]) to service_role;

-- Atomic fixed-window rate limit; returns true if the hit is allowed.
create or replace function public.rl_hit(p_key text, p_window_s int, p_max int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_s) * p_window_s);
  n int;
begin
  insert into rate_limits (key, window_start, hits) values (p_key, w, 1)
  on conflict (key, window_start) do update set hits = rate_limits.hits + 1
  returning hits into n;
  return n <= p_max;
end
$$;
revoke execute on function public.rl_hit(text, int, int) from public, anon, authenticated;
grant  execute on function public.rl_hit(text, int, int) to service_role;

-- Housekeeping, scheduled from supabase/manual/cron.sql.example.
create or replace function public.housekeeping()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from api_cache where stale_until < now();

  -- Hard caps, oldest first: at most 5000 rows AND at most ~100 MB of cached jsonb (by recorded `bytes`).
  delete from api_cache where key in (
    select key from api_cache order by created_at desc offset 5000);
  delete from api_cache where key in (
    select key from (
      select key, sum(bytes) over (order by created_at desc, key) as running from api_cache
    ) s
    where running > 100 * 1024 * 1024);

  delete from rate_limits where window_start < now() - interval '1 day';

  -- Delist old prices ONLY for apps whose refresh is healthy (a failing refresh must not wipe a game).
  delete from prices p using price_sources s
   where p.appid = s.appid
     and s.last_success_at > now() - interval '1 day'
     and p.updated_at < now() - interval '14 days';
end
$$;
revoke execute on function public.housekeeping() from public, anon, authenticated;
grant  execute on function public.housekeeping() to service_role;
