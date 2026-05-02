-- Adds metadata and upsert constraints for scheduled market sync jobs.

alter table public.market_prices
  add column if not exists fetched_at timestamptz not null default now(),
  add column if not exists source_url text,
  add column if not exists market_code text,
  add column if not exists variety text;

create unique index if not exists market_prices_unique_daily_idx
  on public.market_prices (crop_name, market_name, state, price_date);

create index if not exists market_prices_fetched_at_idx
  on public.market_prices (fetched_at desc);
