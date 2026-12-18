-- Equity Pulse research dashboard schema. Run once in Supabase SQL editor.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  full_name text,
  role text not null default 'sales' check (role in ('admin', 'sales')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create table if not exists public.signals (
  id bigint generated always as identity primary key,
  exchange text not null default 'ASX',
  ticker text not null,
  timeframe text not null,
  bar_time timestamptz not null,
  close numeric,
  prev_buy numeric,
  prev_sell numeric,
  prev_delta numeric,
  buy numeric,
  sell numeric,
  delta numeric,
  ratio numeric,
  rule text,
  raw jsonb,
  received_at timestamptz not null default now(),
  unique (exchange, ticker, timeframe, bar_time)
);
create index if not exists signals_bar_time_idx on public.signals (bar_time desc);
create index if not exists signals_ticker_idx on public.signals (ticker);

create table if not exists public.pitch_list (
  id bigint generated always as identity primary key,
  signal_id bigint references public.signals on delete set null,
  exchange text not null default 'ASX',
  ticker text not null,
  note text,
  added_by uuid references auth.users default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.watchlist (
  exchange text not null default 'ASX',
  ticker text not null,
  added_by uuid references auth.users default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (exchange, ticker)
);

alter table public.profiles enable row level security;
alter table public.signals enable row level security;
alter table public.pitch_list enable row level security;
alter table public.watchlist enable row level security;

-- profiles: see your own row, admins see all
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles admin update" on public.profiles;
create policy "profiles admin update" on public.profiles for update to authenticated
  using (public.is_admin());

-- signals: every signed-in user reads; only the webhook (service role) writes
drop policy if exists "signals read" on public.signals;
create policy "signals read" on public.signals for select to authenticated using (true);

-- pitch list and watchlist: shared by the desk
drop policy if exists "pitch read" on public.pitch_list;
create policy "pitch read" on public.pitch_list for select to authenticated using (true);
drop policy if exists "pitch insert" on public.pitch_list;
create policy "pitch insert" on public.pitch_list for insert to authenticated with check (added_by = auth.uid());
drop policy if exists "pitch delete" on public.pitch_list;
create policy "pitch delete" on public.pitch_list for delete to authenticated using (true);

drop policy if exists "watch read" on public.watchlist;
create policy "watch read" on public.watchlist for select to authenticated using (true);
drop policy if exists "watch insert" on public.watchlist;
create policy "watch insert" on public.watchlist for insert to authenticated with check (added_by = auth.uid());
drop policy if exists "watch delete" on public.watchlist;
create policy "watch delete" on public.watchlist for delete to authenticated using (true);


-- Explicit Data API grants (needed when the project was created without
-- "Grant API access to new tables automatically"). RLS policies above still decide which rows.
grant usage on schema public to anon, authenticated, service_role;
grant select, update on public.profiles to authenticated;
grant select on public.signals to authenticated;
grant select, insert, delete on public.pitch_list to authenticated;
grant select, insert, delete on public.watchlist to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_admin() to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- After your first login, make yourself admin:
-- update public.profiles set role = 'admin' where email = 'you@yourdomain.com';
