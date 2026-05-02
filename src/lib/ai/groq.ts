const GROQ_BASE_URL = "https://api.groq.com/openai/v1/chat/completions";

type GroqMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type GroqRequest = {
  model: string;
  messages: GroqMessage[];
  temperature?: number;
  response_format?: { type: "json_object" };
};

function readGroqEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export async function groqChat(request: GroqRequest) {
  const apiKey = readGroqEnv("GROQ_API_KEY");
  if (apiKey.startsWith("sk-or-")) {
    throw new Error(
      "GROQ_API_KEY looks like an OpenRouter key (sk-or-...). Please set your real Groq API key.",
    );
  }

  const response = await fetch(GROQ_BASE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Groq request failed (${response.status}): ${body}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Groq returned an empty response.");
  }

  return content;
}
