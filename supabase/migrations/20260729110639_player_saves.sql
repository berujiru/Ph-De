-- Cloud save for First Ripple.
--
-- One row per authenticated user holding the entire meta-progression blob
-- (the `MetaStateData` shape from src/game/data/metaState.ts) as jsonb. The
-- client is the source of truth for the blob's internal shape / migrations; the
-- DB only stores and namespaces it per user. Row Level Security guarantees a
-- user can only ever read or write their own save.

create table if not exists public.player_saves (
  user_id    uuid        primary key references auth.users (id) on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Stamp updated_at on every write so clients can reason about freshness.
create or replace function public.set_player_saves_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists player_saves_set_updated_at on public.player_saves;
create trigger player_saves_set_updated_at
  before update on public.player_saves
  for each row
  execute function public.set_player_saves_updated_at();

-- Lock every row to its owner.
alter table public.player_saves enable row level security;

drop policy if exists "player_saves_select_own" on public.player_saves;
create policy "player_saves_select_own"
  on public.player_saves for select
  using (auth.uid() = user_id);

drop policy if exists "player_saves_insert_own" on public.player_saves;
create policy "player_saves_insert_own"
  on public.player_saves for insert
  with check (auth.uid() = user_id);

drop policy if exists "player_saves_update_own" on public.player_saves;
create policy "player_saves_update_own"
  on public.player_saves for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "player_saves_delete_own" on public.player_saves;
create policy "player_saves_delete_own"
  on public.player_saves for delete
  using (auth.uid() = user_id);
