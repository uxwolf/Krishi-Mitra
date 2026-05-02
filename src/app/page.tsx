import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-12">
      <div className="space-y-3">
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
          Krishi Mitra
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-4xl">
          Your farming companion on the web
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
          Weather, mandi prices, community forum, practical guides, and a
          plant-health helper — built for your college project with Next.js and
          Supabase.
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {user ? (
            <>
              Signed in as{" "}
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {user.email}
              </span>
              . Next up: Tips, Weather, Market, Forum, and Disease detection
              pages.
            </>
          ) : (
            <>
              You are browsing as a guest.{" "}
              <Link
                href="/register"
                className="font-medium text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
              >
                Create an account
              </Link>{" "}
              to post in the forum and save activity later.
            </>
          )}
        </p>
        <div className="mt-4">
          <div className="flex flex-wrap gap-2">
            <Link
              href="/weather"
              className="inline-flex rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Open weather feature
            </Link>
            <Link
              href="/forum"
              className="inline-flex rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              Open forum
            </Link>
            <Link
              href="/market"
              className="inline-flex rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              Open market
            </Link>
            <Link
              href="/tips"
              className="inline-flex rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              Open tips
            </Link>
            <Link
              href="/disease"
              className="inline-flex rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              Open disease detection
            </Link>
          </div>
        </div>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {[
          ["Weather", "Open-Meteo forecasts (no API key)."],
          ["Market", "Curated crop and mandi prices from Supabase."],
          ["Forum", "Public read; sign in to post."],
          ["Tips & guide", "Seasonal and crop-specific advice."],
          ["Disease helper", "Photo + Grok JSON output with disclaimers."],
        ].map(([title, desc]) => (
          <li
            key={title}
            className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/40"
          >
            <p className="font-medium text-zinc-900 dark:text-zinc-50">
              {title}
            </p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {desc}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
