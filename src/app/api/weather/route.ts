import { NextResponse } from "next/server";

const WEATHER_BASE_URL = "https://api.open-meteo.com/v1/forecast";
const GEOCODE_BASE_URL = "https://geocoding-api.open-meteo.com/v1/search";

type GeocodeResult = {
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const location = searchParams.get("location")?.trim();

  if (!location) {
    return NextResponse.json(
      { error: "Missing required query param: location" },
      { status: 400 },
    );
  }

  const geoUrl = new URL(GEOCODE_BASE_URL);
  geoUrl.searchParams.set("name", location);
  geoUrl.searchParams.set("count", "1");
  geoUrl.searchParams.set("language", "en");
  geoUrl.searchParams.set("format", "json");

  const geoResponse = await fetch(geoUrl, { cache: "no-store" });
  if (!geoResponse.ok) {
    return NextResponse.json(
      { error: "Failed to resolve location." },
      { status: 502 },
    );
  }

  const geoData = (await geoResponse.json()) as { results?: GeocodeResult[] };
  const place = geoData.results?.[0];

  if (!place) {
    return NextResponse.json(
      { error: "Location not found. Try a nearby city or district name." },
      { status: 404 },
    );
  }

  const weatherUrl = new URL(WEATHER_BASE_URL);
  weatherUrl.searchParams.set("latitude", String(place.latitude));
  weatherUrl.searchParams.set("longitude", String(place.longitude));
  weatherUrl.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
  );
  weatherUrl.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
  );
  weatherUrl.searchParams.set("forecast_days", "7");
  weatherUrl.searchParams.set("timezone", "auto");

  const weatherResponse = await fetch(weatherUrl, { cache: "no-store" });
  if (!weatherResponse.ok) {
    return NextResponse.json(
      { error: "Failed to fetch weather data." },
      { status: 502 },
    );
  }

  const weatherData = await weatherResponse.json();

  return NextResponse.json({
    location: {
      name: place.name,
      region: place.admin1 ?? "",
      country: place.country ?? "",
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: weatherData.timezone ?? place.timezone ?? "auto",
    },
    current: weatherData.current,
    daily: weatherData.daily,
  });
}
