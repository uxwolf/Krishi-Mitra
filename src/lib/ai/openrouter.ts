import fs from "node:fs";
import path from "node:path";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1/chat/completions";

type OpenRouterMessage = {
  role: "system" | "user" | "assistant";
  content:
    | string
    | Array<
        | { type: "text"; text: string }
        | { type: "image_url"; image_url: { url: string } }
      >;
};

type OpenRouterRequest = {
  model: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  response_format?: { type: "json_object" };
};

function readEnv(name: string): string {
  const value = process.env[name];
  if (value) {
    return value;
  }

  // Fallback for local dev: if framework env injection misses a key,
  // read it directly from .env.local on the server.
  const envLocal = readFromEnvLocal(name);
  if (envLocal) {
    return envLocal;
  }

  const legacyFallback =
    name === "OPENROUTER_API_KEY"
      ? process.env.NEXT_PUBLIC_OPENROUTER_API_KEY ?? process.env.GROQ_API_KEY
      : undefined;
  if (legacyFallback) {
    return legacyFallback;
  }

  throw new Error(`Missing required environment variable: ${name}`);
}

let envLocalCache: Record<string, string> | null = null;

function readFromEnvLocal(name: string) {
  if (!envLocalCache) {
    envLocalCache = {};
    try {
      const filePath = findEnvLocalPath();
      if (!filePath) return undefined;
      const content = fs.readFileSync(filePath, "utf8");
      for (const rawLine of content.split("\n")) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const eqIndex = line.indexOf("=");
        if (eqIndex <= 0) continue;
        const key = line.slice(0, eqIndex).trim();
        const val = line.slice(eqIndex + 1).trim();
        envLocalCache[key] = val;
      }
    } catch {
      // Ignore if file unavailable; regular env checks will handle error.
    }
  }

  return envLocalCache[name];
}

function findEnvLocalPath() {
  const seen = new Set<string>();
  const candidates: string[] = [];

  const cwd = process.cwd();
  const pwd = process.env.PWD;
  if (cwd) candidates.push(cwd);
  if (pwd) candidates.push(pwd);

  for (const start of candidates) {
    let dir = path.resolve(start);
    for (let i = 0; i < 8; i += 1) {
      if (seen.has(dir)) break;
      seen.add(dir);
      const candidate = path.join(dir, ".env.local");
      if (fs.existsSync(candidate)) {
        return candidate;
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }

  return null;
}

export async function openRouterChat(request: OpenRouterRequest) {
  const apiKey = readEnv("OPENROUTER_API_KEY");
  const siteUrl = process.env.OPENROUTER_SITE_URL ?? "http://localhost:3000";
  const appName = process.env.OPENROUTER_APP_NAME ?? "Krishi Mitra";

  const response = await fetch(OPENROUTER_BASE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": siteUrl,
      "X-Title": appName,
    },
    body: JSON.stringify(request),
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenRouter request failed (${response.status}): ${body}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenRouter returned an empty response.");
  }

  return content;
}

export function extractJsonObject(raw: string) {
  const trimmed = raw.trim();

  // 1) Fast path: perfect JSON object.
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {}

  // 2) Common case: fenced markdown JSON.
  const fenced = extractFromCodeFence(trimmed);
  if (fenced) {
    try {
      return JSON.parse(fenced) as unknown;
    } catch {}
  }

  // 3) Robust extraction: first balanced JSON object in noisy text.
  const balanced = extractFirstBalancedJsonObject(trimmed);
  if (balanced) {
    try {
      return JSON.parse(balanced) as unknown;
    } catch {}
    // 4) Minimal cleanup for frequent model mistakes.
    try {
      return JSON.parse(cleanJsonString(balanced)) as unknown;
    } catch {}
  }

  throw new Error("Model response was not valid JSON.");
}

function extractFromCodeFence(input: string) {
  const match = input.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return match?.[1]?.trim();
}

function extractFirstBalancedJsonObject(input: string) {
  const start = input.indexOf("{");
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < input.length; i += 1) {
    const ch = input[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === "{") {
      depth += 1;
      continue;
    }
    if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        return input.slice(start, i + 1);
      }
    }
  }

  return null;
}

function cleanJsonString(input: string) {
  // Remove trailing commas before object/array close.
  return input.replace(/,\s*([}\]])/g, "$1");
}
