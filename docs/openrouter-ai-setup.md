# OpenRouter AI Setup

This project now includes:

- `POST /api/ai/tips` for AI-generated farming tips
- `POST /api/ai/disease-detect` for image-based disease analysis

## 1) Environment variables

Add to `.env.local`:

```bash
OPENROUTER_API_KEY=your_openrouter_key
OPENROUTER_TEXT_MODEL=your_text_model
OPENROUTER_VISION_MODEL=your_vision_model
OPENROUTER_SITE_URL=http://localhost:3000
OPENROUTER_APP_NAME=Krishi Mitra
```

## 2) Supabase migrations

Run in SQL editor:

1. `supabase/migrations/005_tips_guides.sql`
2. `supabase/migrations/006_disease_checks.sql`

## 3) Usage

- Open `http://localhost:3000/tips` and generate tips.
- Open `http://localhost:3000/disease` and upload a plant image.

If logged in, generated tips and disease checks are saved to Supabase tables.
