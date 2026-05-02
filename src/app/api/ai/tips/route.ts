import { groqChat } from "@/lib/ai/groq";
import { extractJsonObject } from "@/lib/ai/openrouter";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type TipsRequest = {
  crop: string;
  issue: string;
  season?: string;
  stage?: string;
  language?: "en" | "hi";
  save?: boolean;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<TipsRequest>;
  const crop = body.crop?.trim();
  const issue = body.issue?.trim();
  const season = body.season?.trim() || "all";
  const stage = body.stage?.trim() || "general";
  const language = body.language === "hi" ? "hi" : "en";
  const save = body.save === true;

  if (!crop || !issue) {
    return NextResponse.json(
      { error: "crop and issue are required." },
      { status: 400 },
    );
  }

  const model =
    process.env.GROQ_TEXT_MODEL ?? "llama-3.3-70b-versatile";
  if (!model) {
    return NextResponse.json(
      { error: "GROQ_TEXT_MODEL is not configured." },
      { status: 500 },
    );
  }

  const systemPrompt =
    language === "hi"
      ? "आप कृषि सलाह सहायक हैं। हमेशा JSON में जवाब दें। स्पष्ट, सुरक्षित और व्यावहारिक सलाह दें। निश्चित निदान का दावा न करें।"
      : "You are an agriculture advisory assistant. Always respond with strict JSON. Give practical and safe guidance. Never claim absolute certainty.";

  const userPrompt = `Generate actionable farming guidance in JSON for:
- crop: ${crop}
- issue: ${issue}
- season: ${season}
- stage: ${stage}

Return ONLY valid JSON with this exact shape:
{
  "title": "string",
  "summary": "string",
  "steps": ["string", "string", "string"],
  "do_items": ["string", "string"],
  "dont_items": ["string", "string"],
  "warning": "string",
  "confidence": "low|medium|high",
  "disclaimer": "string"
}
`;

  try {
    const raw = await groqChat({
      model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    let parsed: {
      title?: string;
      summary?: string;
      steps?: string[];
      do_items?: string[];
      dont_items?: string[];
      warning?: string;
      confidence?: "low" | "medium" | "high";
      disclaimer?: string;
    };

    try {
      parsed = extractJsonObject(raw) as typeof parsed;
    } catch {
      // One strict retry to reduce intermittent JSON-shape failures.
      const retryRaw = await groqChat({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `${userPrompt}

IMPORTANT: Return only a valid JSON object with double-quoted keys and values where applicable.
Do not include markdown, code fences, comments, or extra text.`,
          },
        ],
      });
      parsed = extractJsonObject(retryRaw) as typeof parsed;
    }

    if (
      !parsed.title ||
      !parsed.summary ||
      !Array.isArray(parsed.steps) ||
      !Array.isArray(parsed.do_items) ||
      !Array.isArray(parsed.dont_items)
    ) {
      return NextResponse.json(
        { error: "AI response schema validation failed." },
        { status: 502 },
      );
    }

    if (save) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const slug = `${slugify(crop)}-${slugify(issue)}-${Date.now()}`;
        await supabase.from("tips_guides").insert({
          slug,
          title: parsed.title,
          summary: parsed.summary,
          crop,
          topic: issue,
          season,
          stage,
          language,
          steps: parsed.steps,
          do_items: parsed.do_items,
          dont_items: parsed.dont_items,
          warning: parsed.warning ?? null,
          confidence: parsed.confidence ?? "medium",
          disclaimer:
            parsed.disclaimer ??
            "AI-assisted guidance. Verify with local agronomist before major decisions.",
          source: "groq",
          user_id: user.id,
          is_published: false,
        });
      }
    }

    return NextResponse.json({ result: parsed });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Tips generation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
