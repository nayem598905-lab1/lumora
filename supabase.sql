create table public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  url text not null,
  shape text not null default 'auto' check (shape in ('auto','wide','tall')),
  created_at timestamptz not null default now()
);
create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);

alter table public.videos enable row level security;
alter table public.admins enable row level security;
grant select on public.videos to anon, authenticated;
grant insert, update, delete on public.videos to authenticated;
grant select on public.admins to authenticated;

create policy "read videos" on public.videos for select using (true);
create policy "read own admin row" on public.admins for select to authenticated using (user_id = auth.uid());
create policy "admin writes" on public.videos for all to authenticated
  using (exists (select 1 from public.admins where user_id = auth.uid()))
  with check (exists (select 1 from public.admins where user_id = auth.uid()));

-- Authentication > Users > Add user দিয়ে ইউজার বানানোর পর, নিজের ইমেইল বসিয়ে এটা চালান:
-- insert into public.admins select id from auth.users where email = 'you@example.com';

alter table public.videos
  add column if not exists ad1 text not null default '',
  add column if not exists ad2 text not null default '';
