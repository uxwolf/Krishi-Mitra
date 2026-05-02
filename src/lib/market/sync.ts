type SourceRow = Record<string, unknown>;

type NormalizedMarketRow = {
  crop_name: string;
  market_name: string;
  state: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  price_unit: string;
  price_date: string;
  source: string;
  source_url: string;
  fetched_at: string;
  market_code?: string;
  variety?: string;
};

function pickString(row: SourceRow, keys: string[], fallback = ""): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return fallback;
}

function pickNumber(row: SourceRow, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value.replace(/,/g, ""));
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  return fallback;
}

function toISODate(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return new Date().toISOString().slice(0, 10);

  // Supports DD/MM/YYYY and DD-MM-YYYY sources.
  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  const date = new Date(trimmed);
  if (Number.isNaN(date.valueOf())) {
    return new Date().toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

export async function fetchAndNormalizeMarketRows() {
  const sourceUrl = process.env.MARKET_SOURCE_URL;
  const sourceName = process.env.MARKET_SOURCE_NAME ?? "External API";

  if (!sourceUrl) {
    throw new Error("MARKET_SOURCE_URL is not configured.");
  }

  const headers: HeadersInit = {};
  if (process.env.MARKET_SOURCE_API_KEY) {
    headers["Authorization"] = `Bearer ${process.env.MARKET_SOURCE_API_KEY}`;
  }

  const response = await fetch(sourceUrl, {
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Source API failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as unknown;
  const records = Array.isArray(payload)
    ? payload
    : (payload as { records?: unknown[]; data?: unknown[] });

  const rows = (Array.isArray(records) ? records : records.records ?? records.data ?? [])
    .filter((row): row is SourceRow => !!row && typeof row === "object");

  const fetchedAt = new Date().toISOString();

  const normalized: NormalizedMarketRow[] = rows
    .map((row) => {
      const cropName = pickString(row, ["crop_name", "commodity", "crop", "Crop"]);
      const marketName = pickString(row, ["market_name", "market", "mandi", "Market"]);
      const state = pickString(row, ["state", "State", "state_name"]);

      const minPrice = pickNumber(row, ["min_price", "minPrice", "min", "Min Price"]);
      const maxPrice = pickNumber(row, ["max_price", "maxPrice", "max", "Max Price"]);
      const modalRaw = pickNumber(row, [
        "modal_price",
        "modalPrice",
        "modal",
        "Modal Price",
      ]);
      const modalPrice =
        modalRaw > 0
          ? modalRaw
          : minPrice > 0 && maxPrice > 0
            ? Math.round((minPrice + maxPrice) / 2)
            : 0;

      const priceDate = toISODate(
        pickString(row, ["price_date", "arrival_date", "date", "Date"]),
      );
      const unit = pickString(row, ["price_unit", "unit"], "INR/quintal");

      return {
        crop_name: cropName,
        market_name: marketName,
        state,
        min_price: minPrice,
        max_price: maxPrice,
        modal_price: modalPrice,
        price_unit: unit,
        price_date: priceDate,
        source: sourceName,
        source_url: sourceUrl,
        fetched_at: fetchedAt,
        market_code: pickString(row, ["market_code", "marketCode"]) || undefined,
        variety: pickString(row, ["variety", "Variety"]) || undefined,
      };
    })
    .filter(
      (row) =>
        row.crop_name &&
        row.market_name &&
        row.state &&
        row.max_price >= row.min_price &&
        row.modal_price >= row.min_price &&
        row.modal_price <= row.max_price,
    );

  return normalized;
}
