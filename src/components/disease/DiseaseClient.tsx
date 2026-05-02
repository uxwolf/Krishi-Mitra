"use client";

import { FormEvent, useEffect, useState } from "react";

type DiseaseResult = {
  leaf_observations: string;
  disease_information: string;
  most_likely: string;
  possible_diseases: string[];
  confidence: "low" | "medium" | "high";
  symptoms_detected?: string[];
  immediate_steps: string[];
  prevention?: string[];
  consult_expert_when?: string;
  disclaimer?: string;
};

async function fileToBase64(file: File) {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
  return dataUrl.split(",")[1] ?? "";
}

export function DiseaseClient() {
  const [crop, setCrop] = useState("");
  const [location, setLocation] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiseaseResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!file) {
      setError("Please upload a plant image.");
      return;
    }

    setLoading(true);
    try {
      const imageBase64 = await fileToBase64(file);
      const response = await fetch("/api/ai/disease-detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          mimeType: file.type || "image/jpeg",
          crop,
          location,
          language: "en",
          save: true,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        result?: DiseaseResult;
      };

      if (!response.ok || !payload.result) {
        setError(payload.error ?? "Could not analyze disease.");
        return;
      }

      setResult(payload.result);
    } catch {
      setError("Network error while analyzing image.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Plant Disease Detection
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Upload a plant image and get AI-assisted analysis using OpenRouter.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900/60"
      >
        <input
          placeholder="Crop (e.g. Tomato)"
          value={crop}
          onChange={(e) => setCrop(e.target.value)}
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <input
          placeholder="Location (e.g. Kanpur)"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <div className="sm:col-span-2">
          <label
            htmlFor="disease-image-upload"
            className="mb-2 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            Upload diseased leaf image
          </label>
          <input
            id="disease-image-upload"
            type="file"
            accept="image/*"
            required
            onChange={(e) => {
              const nextFile = e.target.files?.[0] ?? null;
              setFile(nextFile);
              setPreviewUrl(nextFile ? URL.createObjectURL(nextFile) : null);
            }}
            className="block w-full rounded-lg border border-dashed border-zinc-400 bg-zinc-50 px-3 py-2 text-sm text-zinc-700 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-600 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-emerald-700 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-300"
          />
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            JPG, PNG or WEBP image of the affected leaf.
          </p>
          {file ? (
            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
              Selected: {file.name}
            </p>
          ) : null}
        </div>
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Selected diseased leaf preview"
            className="max-h-52 rounded-lg border border-zinc-700 object-contain sm:col-span-2"
          />
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2 sm:w-fit"
        >
          {loading ? "Analyzing..." : "Analyze image"}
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
            <h2 className="text-2xl font-semibold">{result.most_likely}</h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Possible: {result.possible_diseases.join(", ")}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Leaf observations</h3>
            <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
              {result.leaf_observations}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Disease information</h3>
            <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
              {result.disease_information}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Immediate steps</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {result.immediate_steps.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          {result.prevention?.length ? (
            <div>
              <h3 className="text-sm font-semibold">Prevention</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {result.prevention.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {result.consult_expert_when ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
              {result.consult_expert_when}
            </p>
          ) : null}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {result.disclaimer ??
              "AI-assisted estimate only. Confirm with a local plant expert before treatment decisions."}
          </p>
        </section>
      ) : null}
    </div>
  );
}
