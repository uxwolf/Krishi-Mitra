import { fetchAndNormalizeMarketRows } from "@/lib/market/sync";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const syncSecret = process.env.MARKET_SYNC_SECRET;
  const providedSecret = request.headers.get("x-market-sync-secret");

  if (!syncSecret || providedSecret !== syncSecret) {
    return NextResponse.json({ error: "Unauthorized sync request." }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      {
        error:
          "Missing Supabase configuration. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      },
      { status: 500 },
    );
  }

  try {
    const normalizedRows = await fetchAndNormalizeMarketRows();

    if (normalizedRows.length === 0) {
      return NextResponse.json(
        { message: "No valid rows found from source.", upserted: 0 },
        { status: 200 },
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { error } = await adminClient.from("market_prices").upsert(normalizedRows, {
      onConflict: "crop_name,market_name,state,price_date",
    });

    if (error) {
      return NextResponse.json(
        { error: "Upsert failed.", details: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { message: "Market sync complete.", upserted: normalizedRows.length },
      { status: 200 },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected market sync failure.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
