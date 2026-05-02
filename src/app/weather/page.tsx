import { WeatherClient } from "@/components/weather/WeatherClient";

export const metadata = {
  title: "Weather",
};

export default function WeatherPage() {
  return <WeatherClient />;
}
