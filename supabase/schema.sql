-- =====================================================================
-- Monito Monita: database setup
-- Paste this whole file into Supabase > SQL Editor > New query > Run.
-- Run it once, on a new project.
-- =====================================================================


-- 1. TABLES -----------------------------------------------------------

-- Everyone who registered. The admin account is here too, marked is_admin.
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique,
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);

-- The game itself: one row only. 'lobby' = waiting, 'started' = drawn.
create table public.game (
  id         int primary key default 1 check (id = 1),
  status     text not null default 'lobby' check (status in ('lobby', 'started')),
  started_at timestamptz
);
insert into public.game (id) values (1);

-- Who drew whom. giver = the player, receiver = their monito/monita.
create table public.draws (
  giver_id    uuid primary key references public.profiles (id) on delete cascade,
  receiver_id uuid not null references public.profiles (id) on delete cascade,
  check (giver_id <> receiver_id)
);


-- 2. HELPER: is the signed-in user the admin? -------------------------

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;


-- 3. NEW ACCOUNT -> NEW PLAYER ----------------------------------------
-- Runs automatically whenever someone registers.

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_username text := lower(trim(coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(new.email, '@', 1)
  )));
begin
  if (select status from public.game where id = 1) <> 'lobby' then
    raise exception 'The draw has already started. New players cannot join.';
  end if;

  if v_username !~ '^[a-z0-9_.]{3,20}$' then
    raise exception 'Username must be 3-20 letters, numbers, dots or underscores.';
  end if;

  insert into public.profiles (id, username) values (new.id, v_username);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- 4. SECURITY (who can see what) --------------------------------------

alter table public.profiles enable row level security;
alter table public.game     enable row level security;
alter table public.draws    enable row level security;

-- Names on the wheel and the game status are visible to everyone.
create policy "Everyone can see who joined"
  on public.profiles for select using (true);

create policy "Everyone can see the game status"
  on public.game for select using (true);

-- A player can only see their OWN draw. The admin can see all of them.
create policy "Players see only their own draw, admin sees all"
  on public.draws for select to authenticated
  using (giver_id = auth.uid() or public.is_admin());

-- There are no insert/update/delete policies, so nobody can change the
-- tables directly. Changes only happen through the admin functions below.

-- New Supabase projects do not open new tables to the website by
-- themselves, so allow reading here (the policies above still decide
-- which rows each person sees).
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.game to anon, authenticated;
grant select on public.draws to authenticated;
grant execute on function public.is_admin() to anon, authenticated;


-- 5. ADMIN ACTIONS ----------------------------------------------------

-- The big START button: draws everyone at once.
-- Players are shuffled into one circle and each gives to the next one,
-- so nobody gets themselves and nobody is left out.
create or replace function public.start_draw()
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_ids uuid[];
  n int;
begin
  if not public.is_admin() then
    raise exception 'Only the admin can start the draw.';
  end if;

  perform 1 from public.game where id = 1 and status = 'lobby' for update;
  if not found then
    raise exception 'The draw has already started.';
  end if;

  select array_agg(id order by random()) into v_ids
  from public.profiles where not is_admin;

  n := coalesce(array_length(v_ids, 1), 0);
  if n < 3 then
    raise exception 'At least 3 players are needed to start.';
  end if;

  insert into public.draws (giver_id, receiver_id)
  select v_ids[i], v_ids[(i % n) + 1] from generate_series(1, n) as i;

  update public.game set status = 'started', started_at = now() where id = 1;
end;
$$;

-- RESET button: deletes the draw and reopens the lobby.
create or replace function public.reset_game()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only the admin can reset the game.';
  end if;

  delete from public.draws where true;
  update public.game set status = 'lobby', started_at = null where id = 1;
end;
$$;

-- REMOVE a player who joined by mistake (only while in the lobby).
create or replace function public.remove_player(p_player_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only the admin can remove players.';
  end if;
  if (select status from public.game where id = 1) <> 'lobby' then
    raise exception 'Reset the game before removing players.';
  end if;
  if p_player_id = auth.uid() then
    raise exception 'You cannot remove the admin account.';
  end if;

  delete from auth.users where id = p_player_id;
end;
$$;

revoke execute on function public.start_draw()          from public, anon;
revoke execute on function public.reset_game()          from public, anon;
revoke execute on function public.remove_player(uuid)   from public, anon;
grant  execute on function public.start_draw()          to authenticated;
grant  execute on function public.reset_game()          to authenticated;
grant  execute on function public.remove_player(uuid)   to authenticated;


-- 6. LIVE UPDATES -----------------------------------------------------
-- Lets every phone update instantly when someone joins or the admin
-- presses START.

alter publication supabase_realtime add table public.profiles, public.game;
