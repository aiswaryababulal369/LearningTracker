-- Study Tracker schema. Safe to paste into the Supabase SQL editor once, on a new project.
-- Every table carries user_id, is protected by row-level security, and links to its
-- parent with (id, user_id) so a row can never point at another user's data.

create table public.syllabus (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null check (length(trim(title)) > 0),
  priority    text,
  goal        text,
  created_at  timestamptz not null default now(),
  unique (id, user_id)
);

create table public.section (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid(),
  syllabus_id  uuid not null,
  title        text not null,
  position     integer not null,
  unique (id, syllabus_id, user_id),
  foreign key (syllabus_id, user_id) references public.syllabus (id, user_id) on delete cascade
);

create table public.item (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid(),
  syllabus_id        uuid not null,
  section_id         uuid not null,
  kind               text not null default 'topic'
                       check (kind in ('topic', 'exercise', 'interview', 'criteria')),
  text               text not null,
  position           integer not null,
  status             text not null default 'not_started'
                       check (status in ('not_started', 'learning', 'practicing', 'completed', 'revision')),
  status_changed_at  timestamptz,
  completed_at       timestamptz,
  unique (id, syllabus_id, user_id),
  unique (id, user_id),
  foreign key (section_id, syllabus_id, user_id)
    references public.section (id, syllabus_id, user_id) on delete cascade
);

create table public.daily_pick (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid(),
  date         date not null,
  syllabus_id  uuid not null,
  item_id      uuid not null,
  unique (user_id, date, syllabus_id),
  foreign key (item_id, syllabus_id, user_id)
    references public.item (id, syllabus_id, user_id) on delete cascade
);

-- item_id is null for the syllabus-level notepad.
create table public.note (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid(),
  syllabus_id  uuid not null,
  item_id      uuid,
  body_md      text not null default '',
  updated_at   timestamptz not null default now(),
  unique nulls not distinct (user_id, syllabus_id, item_id),
  foreign key (syllabus_id, user_id) references public.syllabus (id, user_id) on delete cascade,
  foreign key (item_id, syllabus_id, user_id)
    references public.item (id, syllabus_id, user_id) on delete cascade
);

-- Append-only history. Deleting a syllabus keeps its days in the streak and heatmap.
create table public.activity_log (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id      uuid,
  from_status  text not null,
  to_status    text not null,
  at           timestamptz not null default now(),
  foreign key (item_id, user_id) references public.item (id, user_id) on delete set null (item_id)
);

create index section_syllabus_idx on public.section (syllabus_id);
create index item_syllabus_idx on public.item (syllabus_id, position);
create index item_section_idx on public.item (section_id);
create index daily_pick_item_idx on public.daily_pick (item_id);
create index note_item_idx on public.note (item_id);
create index activity_log_user_at_idx on public.activity_log (user_id, at);
create index activity_log_item_idx on public.activity_log (item_id);

-- ---------------------------------------------------------------- status changes
-- One place stamps the dates and writes the history, so they can never disagree.
-- The app may send status_changed_at (for a change made offline); future times are clamped.
create function public.item_status_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'completed' and new.completed_at is null then
      new.completed_at := now();
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status_changed_at is null or new.status_changed_at is not distinct from old.status_changed_at then
      new.status_changed_at := now();
    else
      new.status_changed_at := least(new.status_changed_at, now());
    end if;
    new.completed_at := case when new.status = 'completed' then new.status_changed_at end;
    insert into public.activity_log (user_id, item_id, from_status, to_status, at)
    values (new.user_id, new.id, old.status, new.status, new.status_changed_at);
  end if;
  return new;
end $$;

create trigger item_status_stamp before insert or update on public.item
  for each row execute function public.item_status_stamp();

-- ---------------------------------------------------------------- import
-- Saves a parsed syllabus in one transaction: either all of it lands or none of it.
create function public.import_syllabus(payload jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  new_syllabus uuid;
  new_section  uuid;
  sec          record;
  next_pos     integer := 0;
begin
  insert into public.syllabus (title, priority, goal)
  values (payload ->> 'title', payload ->> 'priority', payload ->> 'goal')
  returning id into new_syllabus;

  for sec in
    select value, ordinality from jsonb_array_elements(payload -> 'sections') with ordinality
  loop
    insert into public.section (syllabus_id, title, position)
    values (new_syllabus, sec.value ->> 'title', sec.ordinality - 1)
    returning id into new_section;

    insert into public.item (syllabus_id, section_id, kind, text, status, position)
    select new_syllabus, new_section, i.value ->> 'kind', i.value ->> 'text', i.value ->> 'status',
           next_pos + i.ordinality - 1
    from jsonb_array_elements(sec.value -> 'items') with ordinality as i;

    next_pos := next_pos + jsonb_array_length(sec.value -> 'items');
  end loop;
  return new_syllabus;
end $$;

-- ---------------------------------------------------------------- row-level security
alter table public.syllabus     enable row level security;
alter table public.section      enable row level security;
alter table public.item         enable row level security;
alter table public.daily_pick   enable row level security;
alter table public.note         enable row level security;
alter table public.activity_log enable row level security;

create policy "own rows" on public.syllabus for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.section for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.item for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.daily_pick for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.note for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.activity_log for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------- API access
-- New Supabase projects expose nothing by default, so access is granted explicitly.
-- Signed-out visitors (anon) get nothing at all.
revoke all on public.syllabus, public.section, public.item, public.daily_pick, public.note,
  public.activity_log from anon, authenticated;
grant select, insert, update, delete on public.syllabus, public.section, public.item, public.note
  to authenticated;
grant select, insert on public.daily_pick, public.activity_log to authenticated;

revoke execute on function public.import_syllabus(jsonb) from public, anon;
grant execute on function public.import_syllabus(jsonb) to authenticated;
revoke execute on function public.item_status_stamp() from public, anon, authenticated;
