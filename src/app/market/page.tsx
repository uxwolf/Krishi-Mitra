import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Market",
};

type MarketSearchParams = {
  q?: string;
  state?: string;
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function MarketPage({
  searchParams,
}: {
  searchParams: Promise<MarketSearchParams>;
}) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const stateFilter = params.state?.trim() ?? "all";

  const supabase = await createClient();

  let marketQuery = supabase
    .from("market_prices")
    .select(
      "id, crop_name, market_name, state, min_price, max_price, modal_price, price_unit, price_date, source, fetched_at",
    )
    .order("fetched_at", { ascending: false })
    .order("price_date", { ascending: false })
    .order("crop_name", { ascending: true })
    .limit(100);

  if (query) {
    marketQuery = marketQuery.or(
      `crop_name.ilike.%${query}%,market_name.ilike.%${query}%`,
    );
  }

  if (stateFilter && stateFilter !== "all") {
    marketQuery = marketQuery.eq("state", stateFilter);
  }

  const [{ data: rows, error }, { data: statesRows }] = await Promise.all([
    marketQuery,
    supabase
      .from("market_prices")
      .select("state")
      .order("state", { ascending: true }),
  ]);

  const states = [...new Set((statesRows ?? []).map((row) => row.state))];
  const latestFetchedAt = rows?.[0]?.fetched_at ?? null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Market Prices</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          View mandi/crop prices. Data is stored in Supabase and can be updated
          as you add real sources.
        </p>
        {latestFetchedAt ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Last synced: {formatDateTime(latestFetchedAt)}
          </p>
        ) : null}
      </div>

      <form className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:grid-cols-[1fr_220px_auto] dark:border-zinc-800 dark:bg-zinc-900/60">
        <input
          type="text"
          name="q"
          defaultValue={query}
          placeholder="Search crop or mandi (e.g. wheat, nashik)"
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />

        <select
          name="state"
          defaultValue={stateFilter}
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <option value="all">All states</option>
          {states.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700"
        >
          Apply filters
        </button>
      </form>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
          Could not load market data. Run `003_market.sql` in Supabase SQL
          editor, then refresh this page.
        </p>
      ) : null}

      {(rows ?? []).length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-100 text-left text-xs uppercase tracking-wide text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              <tr>
                <th className="px-4 py-3">Crop</th>
                <th className="px-4 py-3">Market</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3">Min</th>
                <th className="px-4 py-3">Max</th>
                <th className="px-4 py-3">Modal</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Fetched</th>
              </tr>
            </thead>
            <tbody>
              {rows?.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-zinc-200 dark:border-zinc-800"
                >
                  <td className="px-4 py-3 font-medium">{row.crop_name}</td>
                  <td className="px-4 py-3">{row.market_name}</td>
                  <td className="px-4 py-3">{row.state}</td>
                  <td className="px-4 py-3">
                    {formatPrice(Number(row.min_price))}
                  </td>
                  <td className="px-4 py-3">
                    {formatPrice(Number(row.max_price))}
                  </td>
                  <td className="px-4 py-3 font-medium text-emerald-700 dark:text-emerald-400">
                    {formatPrice(Number(row.modal_price))} {row.price_unit}
                  </td>
                  <td className="px-4 py-3">{formatDate(row.price_date)}</td>
                  <td className="px-4 py-3">{row.source ?? "-"}</td>
                  <td className="px-4 py-3">
                    {row.fetched_at ? formatDateTime(row.fetched_at) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
          No market rows found for this filter. Try clearing filters or seed the
          table with `003_market.sql`.
        </p>
      )}
    </div>
  );
}
