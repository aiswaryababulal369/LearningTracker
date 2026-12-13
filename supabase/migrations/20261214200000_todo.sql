-- Partu to-do list. Paste into the Supabase SQL editor and run. Running it again does no harm.

create table if not exists public.todo (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date        date not null,
  text        text not null check (length(trim(text)) between 1 and 300),
  done_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists todo_user_date_idx on public.todo (user_id, date);

-- Only you can see or change your to-dos. Signed-out visitors get nothing at all.
alter table public.todo enable row level security;
drop policy if exists "own rows" on public.todo;
create policy "own rows" on public.todo for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.todo from anon, authenticated;
grant select, insert, update, delete on public.todo to authenticated;

-- Tells the API about the new table straight away.
notify pgrst, 'reload schema';
