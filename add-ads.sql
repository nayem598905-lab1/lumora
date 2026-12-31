alter table public.videos
  add column if not exists ad1 text not null default '',
  add column if not exists ad2 text not null default '';
