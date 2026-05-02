"use client";

import { FormEvent, useState } from "react";

type TipsResult = {
  title: string;
  summary: string;
  steps: string[];
  do_items: string[];
  dont_items: string[];
  warning?: string;
  confidence: "low" | "medium" | "high";
  disclaimer?: string;
};

export function TipsClient() {
  const [crop, setCrop] = useState("");
  const [issue, setIssue] = useState("");
  const [season, setSeason] = useState("");
  const [stage, setStage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TipsResult | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/ai/tips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          crop,
          issue,
          season,
          stage,
          language: "en",
          save: true,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        result?: TipsResult;
      };

      if (!response.ok || !payload.result) {
        setError(payload.error ?? "Could not generate tips.");
        return;
      }

      setResult(payload.result);
    } catch {
      setError("Network error while generating tips.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Tips & Guide</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Generate AI-assisted crop guidance using OpenRouter.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900/60"
      >
        <input
          required
          placeholder="Crop (e.g. Wheat)"
          value={crop}
          onChange={(e) => setCrop(e.target.value)}
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <input
          required
          placeholder="Issue (e.g. leaf yellowing)"
          value={issue}
          onChange={(e) => setIssue(e.target.value)}
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <input
          placeholder="Season (e.g. Rabi)"
          value={season}
          onChange={(e) => setSeason(e.target.value)}
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <input
          placeholder="Crop stage (e.g. vegetative)"
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <button
          type="submit"
          disabled={loading}
          className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2 sm:w-fit"
        >
          {loading ? "Generating..." : "Generate tips"}
        </button>
      </form>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </p>
      ) : null}

      {result ? (
        <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-500">
              Confidence: {result.confidence}
            </p>
            <h2 className="text-2xl font-semibold">{result.title}</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {result.summary}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Steps</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {result.steps.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                Do
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {result.do_items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-red-700 dark:text-red-300">
                Avoid
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {result.dont_items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {result.warning ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
              {result.warning}
            </p>
          ) : null}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {result.disclaimer ??
              "AI-assisted guidance. Confirm with local agronomist before major decisions."}
          </p>
        </section>
      ) : null}
    </div>
  );
}
