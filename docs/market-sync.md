# Market Sync Setup

This project supports market price sync via:

- `POST /api/admin/market-sync`
- source fetch + normalize + upsert into `market_prices`

## 1) Run SQL migrations

Run these in Supabase SQL editor:

1. `supabase/migrations/003_market.sql`
2. `supabase/migrations/004_market_realtime.sql`

## 2) Configure environment

In `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

MARKET_SOURCE_URL=https://your-source-api.example.com/prices
MARKET_SOURCE_NAME=Your Source Name
MARKET_SOURCE_API_KEY=

MARKET_SYNC_SECRET=choose-a-long-random-secret
```

## 3) Trigger sync manually

```bash
curl -X POST "http://localhost:3000/api/admin/market-sync" \
  -H "x-market-sync-secret: YOUR_MARKET_SYNC_SECRET"
```

Expected response:

```json
{
  "message": "Market sync complete.",
  "upserted": 123
}
```

## 4) Automate

Use a scheduler (GitHub Actions, cron, or Supabase scheduled job) to call this endpoint every 15-60 minutes.
