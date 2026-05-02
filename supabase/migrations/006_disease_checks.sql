create table if not exists public.disease_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  crop text,
  location text,
  model_name text not null,
  most_likely text not null,
  confidence text not null default 'medium',
  result_json jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists disease_checks_user_idx
  on public.disease_checks (user_id, created_at desc);

alter table public.disease_checks enable row level security;

grant select, insert on public.disease_checks to authenticated;

create policy "Users can read own disease checks"
  on public.disease_checks for select
  using (auth.uid() = user_id);

create policy "Users can create own disease checks"
  on public.disease_checks for insert
  with check (auth.uid() = user_id);
