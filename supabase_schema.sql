-- Monopoly Secret Bank database setup
-- Run this once in Supabase SQL Editor.

create table if not exists public.games (
  code text primary key,
  banker_pin_hash text not null,
  starting_money integer not null default 1500,
  created_at timestamptz default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  game_code text not null references public.games(code) on delete cascade,
  name text not null,
  pin_hash text not null,
  balance integer not null default 1500,
  created_at timestamptz default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  game_code text not null references public.games(code) on delete cascade,
  from_player_id text not null,
  to_player_id text not null,
  amount integer not null check (amount > 0),
  note text,
  created_at timestamptz default now()
);

alter table public.games enable row level security;
alter table public.players enable row level security;
alter table public.transactions enable row level security;

-- For a friendly game app, this allows the public website to read/write game data.
-- The app itself controls access using the banker/player PINs and transaction log.
create policy "public games read" on public.games for select using (true);
create policy "public games insert" on public.games for insert with check (true);

create policy "public players read" on public.players for select using (true);
create policy "public players insert" on public.players for insert with check (true);
create policy "public players update" on public.players for update using (true) with check (true);

create policy "public transactions read" on public.transactions for select using (true);
create policy "public transactions insert" on public.transactions for insert with check (true);
create policy "public transactions delete" on public.transactions for delete using (true);

alter publication supabase_realtime add table public.players;
alter publication supabase_realtime add table public.transactions;
