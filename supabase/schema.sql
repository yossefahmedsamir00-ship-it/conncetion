-- بين قلبين: database schema
-- Run this file once in Supabase SQL Editor.
-- Every user signs in anonymously; the database still treats that signed-in
-- anonymous account as role "authenticated" and applies these RLS policies.

create table if not exists public.love_sessions (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  partner_user_id uuid references auth.users(id) on delete set null,
  relationship_type text not null check (
    relationship_type in ('crush', 'relationship', 'friendship', 'unclear', 'other')
  ),
  invite_hash text not null unique check (invite_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

create table if not exists public.love_participants (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.love_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name varchar(24) not null,
  age smallint not null check (age between 13 and 99),
  role text not null check (role in ('initiator', 'partner')),
  created_at timestamptz not null default now(),
  unique (session_id, user_id),
  unique (session_id, role)
);

create table if not exists public.love_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.love_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  answers jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, user_id)
);

create table if not exists public.love_shared_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.love_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  direction text not null check (
    direction in ('continue', 'friendship', 'need_time', 'end', 'unsure')
  ),
  summary text not null,
  shared_at timestamptz not null default now(),
  unique (session_id, user_id)
);

create index if not exists love_participants_session_idx
  on public.love_participants(session_id);
create index if not exists love_answers_owner_idx
  on public.love_answers(session_id, user_id);
create index if not exists love_shared_results_session_idx
  on public.love_shared_results(session_id);
create index if not exists love_sessions_created_by_idx
  on public.love_sessions(created_by);
create index if not exists love_sessions_partner_user_id_idx
  on public.love_sessions(partner_user_id);
create index if not exists love_participants_user_id_idx
  on public.love_participants(user_id);
create index if not exists love_answers_user_id_idx
  on public.love_answers(user_id);
create index if not exists love_shared_results_user_id_idx
  on public.love_shared_results(user_id);

alter table public.love_sessions enable row level security;
alter table public.love_participants enable row level security;
alter table public.love_answers enable row level security;
alter table public.love_shared_results enable row level security;

drop policy if exists "members can read their sessions" on public.love_sessions;
create policy "members can read their sessions"
on public.love_sessions
for select
to authenticated
using (
  created_by = (select auth.uid())
  or partner_user_id = (select auth.uid())
);

drop policy if exists "users can create their own sessions" on public.love_sessions;
create policy "users can create their own sessions"
on public.love_sessions
for insert
to authenticated
with check (
  created_by = (select auth.uid())
  and partner_user_id is null
);

drop policy if exists "members can read participant profiles" on public.love_participants;
create policy "members can read participant profiles"
on public.love_participants
for select
to authenticated
using (
  exists (
    select 1
    from public.love_sessions s
    where s.id = love_participants.session_id
      and (
        s.created_by = (select auth.uid())
        or s.partner_user_id = (select auth.uid())
      )
  )
);

drop policy if exists "members can add their own participant profile" on public.love_participants;
create policy "members can add their own participant profile"
on public.love_participants
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.love_sessions s
    where s.id = love_participants.session_id
      and (
        (love_participants.role = 'initiator' and s.created_by = (select auth.uid()))
        or (love_participants.role = 'partner' and s.partner_user_id = (select auth.uid()))
      )
  )
);

drop policy if exists "users can read their own answers" on public.love_answers;
create policy "users can read their own answers"
on public.love_answers
for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "session members can save their own answers" on public.love_answers;
create policy "session members can save their own answers"
on public.love_answers
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.love_sessions s
    where s.id = love_answers.session_id
      and (
        s.created_by = (select auth.uid())
        or s.partner_user_id = (select auth.uid())
      )
  )
);

drop policy if exists "users can update their own answers" on public.love_answers;
create policy "users can update their own answers"
on public.love_answers
for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.love_sessions s
    where s.id = love_answers.session_id
      and (
        s.created_by = (select auth.uid())
        or s.partner_user_id = (select auth.uid())
      )
  )
);

drop policy if exists "users can delete their own answers" on public.love_answers;
create policy "users can delete their own answers"
on public.love_answers
for delete
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "session members can read shared summaries" on public.love_shared_results;
create policy "session members can read shared summaries"
on public.love_shared_results
for select
to authenticated
using (
  exists (
    select 1
    from public.love_sessions s
    where s.id = love_shared_results.session_id
      and (
        s.created_by = (select auth.uid())
        or s.partner_user_id = (select auth.uid())
      )
  )
);

drop policy if exists "users can publish their own summary" on public.love_shared_results;
create policy "users can publish their own summary"
on public.love_shared_results
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.love_sessions s
    where s.id = love_shared_results.session_id
      and (
        s.created_by = (select auth.uid())
        or s.partner_user_id = (select auth.uid())
      )
  )
);

drop policy if exists "users can update their own shared summary" on public.love_shared_results;
create policy "users can update their own shared summary"
on public.love_shared_results
for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.love_sessions s
    where s.id = love_shared_results.session_id
      and (
        s.created_by = (select auth.uid())
        or s.partner_user_id = (select auth.uid())
      )
  )
);

drop policy if exists "users can unshare their own summary" on public.love_shared_results;
create policy "users can unshare their own summary"
on public.love_shared_results
for delete
to authenticated
using (user_id = (select auth.uid()));

-- Join is performed by a high-entropy invitation hash. The raw invitation
-- code is never stored in the database.
create or replace function public.join_love_session(p_invite_hash text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session_id uuid;
  v_owner uuid;
  v_partner uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  if p_invite_hash is null
     or length(p_invite_hash) <> 64
     or p_invite_hash !~ '^[0-9a-fA-F]{64}$' then
    raise exception 'Invalid invitation code';
  end if;

  select s.id, s.created_by, s.partner_user_id
    into v_session_id, v_owner, v_partner
  from public.love_sessions s
  where s.invite_hash = lower(p_invite_hash)
    and s.expires_at > now()
  for update;

  if v_session_id is null then
    raise exception 'Invitation is invalid or expired';
  end if;

  if v_owner = (select auth.uid()) then
    raise exception 'You cannot join your own invitation';
  end if;

  if v_partner is not null and v_partner <> (select auth.uid()) then
    raise exception 'This invitation has already been used';
  end if;

  update public.love_sessions
  set partner_user_id = (select auth.uid())
  where id = v_session_id
    and (partner_user_id is null or partner_user_id = (select auth.uid()));

  return v_session_id;
end;
$$;

revoke all on function public.join_love_session(text) from public, anon;
grant execute on function public.join_love_session(text) to authenticated;

-- Remove any project-wide/default anonymous grants from these private-by-ownership tables.
-- Anonymous Auth users assume the authenticated role after sign-in; unauthenticated
-- requests using the anon role must not access these tables directly.
revoke all on public.love_sessions, public.love_participants,
  public.love_answers, public.love_shared_results from anon, public;

-- Keep the public schema exposed in Supabase Data API settings. Explicit grants
-- plus RLS control access to each row for signed-in (including anonymous-auth) users.
grant usage on schema public to authenticated;
grant select, insert on public.love_sessions to authenticated;
grant select, insert on public.love_participants to authenticated;
grant select, insert, update, delete on public.love_answers to authenticated;
grant select, insert, update, delete on public.love_shared_results to authenticated;
