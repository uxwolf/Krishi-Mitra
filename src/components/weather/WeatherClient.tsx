"use client";

import { FormEvent, useState } from "react";

type WeatherResponse = {
  location: {
    name: string;
    region: string;
    country: string;
    latitude: number;
    longitude: number;
    timezone: string;
  };
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
  };
};

type WeatherErrorResponse = {
  error?: string;
};

const WEATHER_LABELS: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Dense drizzle",
  56: "Freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Rain showers",
  81: "Rain showers",
  82: "Violent rain showers",
  85: "Snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Heavy thunderstorm with hail",
};

function prettyDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function WeatherClient() {
  const [query, setQuery] = useState("Delhi");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<WeatherResponse | null>(null);

  async function fetchWeather(location: string) {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/weather?location=${encodeURIComponent(location)}`,
      );
      const payload = (await response.json()) as
        | WeatherResponse
        | WeatherErrorResponse;

      if (!response.ok || !("location" in payload)) {
        const errorPayload = payload as WeatherErrorResponse;
        setError(errorPayload.error ?? "Unable to fetch weather right now.");
        setData(null);
        return;
      }

      setData(payload);
    } catch {
      setError("Network error while fetching weather.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await fetchWeather(query.trim());
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Weather</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Search any city or district to view current conditions and a 7-day
          forecast from Open-Meteo.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row dark:border-zinc-800 dark:bg-zinc-900/60"
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter city or district (e.g. Pune)"
          className="h-10 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-sm outline-none ring-emerald-500/30 focus:border-emerald-500 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Loading..." : "Get forecast"}
        </button>
      </form>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </p>
      ) : null}

      {data ? (
        <>
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {data.location.name}
              {data.location.region ? `, ${data.location.region}` : ""}
              {data.location.country ? `, ${data.location.country}` : ""}
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <p className="text-xs uppercase tracking-wide text-zinc-500">
                  Temperature
                </p>
                <p className="text-2xl font-semibold">
                  {Math.round(data.current.temperature_2m)} deg C
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-zinc-500">
                  Condition
                </p>
                <p className="text-base font-medium">
                  {WEATHER_LABELS[data.current.weather_code] ?? "Unknown"}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-zinc-500">
                  Humidity
                </p>
                <p className="text-base font-medium">
                  {data.current.relative_humidity_2m}%
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-zinc-500">
                  Precipitation
                </p>
                <p className="text-base font-medium">
                  {data.current.precipitation} mm
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-zinc-500">
                  Wind
                </p>
                <p className="text-base font-medium">
                  {Math.round(data.current.wind_speed_10m)} km/h
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
            <h2 className="text-lg font-semibold">7-day forecast</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {data.daily.time.map((day, index) => (
                <article
                  key={day}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-900"
                >
                  <p className="text-sm font-medium">{prettyDate(day)}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {WEATHER_LABELS[data.daily.weather_code[index]] ?? "Unknown"}
                  </p>
                  <p className="mt-3 text-sm">
                    <span className="font-semibold">
                      {Math.round(data.daily.temperature_2m_max[index])} deg C
                    </span>{" "}
                    / {Math.round(data.daily.temperature_2m_min[index])} deg C
                  </p>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                    Rain chance: {data.daily.precipitation_probability_max[index]}%
                  </p>
                </article>
              ))}
            </div>
          </section>
        </>
      ) : (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No forecast loaded yet. Search a place to begin.
        </p>
      )}
    </div>
  );
}
