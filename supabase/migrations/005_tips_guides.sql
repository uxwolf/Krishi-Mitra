create table if not exists public.tips_guides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  slug text not null unique,
  title text not null,
  summary text not null,
  crop text not null,
  topic text not null,
  season text not null default 'all',
  stage text not null default 'general',
  language text not null default 'en',
  steps jsonb not null default '[]'::jsonb,
  do_items jsonb not null default '[]'::jsonb,
  dont_items jsonb not null default '[]'::jsonb,
  warning text,
  confidence text not null default 'medium',
  disclaimer text,
  source text not null default 'openrouter',
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists tips_guides_created_at_idx
  on public.tips_guides (created_at desc);

create index if not exists tips_guides_crop_idx
  on public.tips_guides (crop);

alter table public.tips_guides enable row level security;

grant select on public.tips_guides to anon, authenticated;
grant insert on public.tips_guides to authenticated;

create policy "Published tips are public"
  on public.tips_guides for select
  using (is_published = true or auth.uid() = user_id);

create policy "Users can create own draft tips"
  on public.tips_guides for insert
  with check (auth.uid() = user_id);
