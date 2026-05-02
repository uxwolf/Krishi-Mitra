import { extractJsonObject, openRouterChat } from "@/lib/ai/openrouter";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type DiseaseRequest = {
  imageBase64: string;
  mimeType?: string;
  crop?: string;
  location?: string;
  language?: "en" | "hi";
  save?: boolean;
};

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<DiseaseRequest>;
  const imageBase64 = body.imageBase64?.trim();
  const mimeType = body.mimeType?.trim() || "image/jpeg";
  const crop = body.crop?.trim() || "unknown";
  const location = body.location?.trim() || "unknown";
  const language = body.language === "hi" ? "hi" : "en";
  const save = body.save === true;

  if (!imageBase64) {
    return NextResponse.json(
      { error: "imageBase64 is required." },
      { status: 400 },
    );
  }

  const model =
    process.env.OPENROUTER_VISION_MODEL ??
    process.env.OPENROUTER_MODEL ??
    "nvidia/nemotron-nano-12b-v2-vl:free";
  if (!model) {
    return NextResponse.json(
      { error: "OPENROUTER_VISION_MODEL is not configured." },
      { status: 500 },
    );
  }

  const systemPrompt =
    language === "hi"
      ? "आप पौध रोग सहायक हैं। हमेशा JSON में उत्तर दें। निश्चित निदान का दावा न करें, सुरक्षा चेतावनी दें, और विशेषज्ञ से पुष्टि की सलाह दें।"
      : "You are a plant disease assistant. Always return strict JSON. Do not claim certainty. Include caution and escalation guidance.";

  const userPrompt = `Analyze the plant image and return ONLY JSON:
{
  "leaf_observations": "string",
  "disease_information": "string",
  "most_likely": "string",
  "possible_diseases": ["string", "string"],
  "confidence": "low|medium|high",
  "symptoms_detected": ["string", "string"],
  "immediate_steps": ["string", "string", "string"],
  "prevention": ["string", "string"],
  "consult_expert_when": "string",
  "disclaimer": "string"
}

Context:
- crop: ${crop}
- location: ${location}`;

  try {
    const raw = await openRouterChat({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            { type: "text", text: userPrompt },
            {
              type: "image_url",
              image_url: { url: `data:${mimeType};base64,${imageBase64}` },
            },
          ],
        },
      ],
    });

    const parsed = extractJsonObject(raw) as {
      leaf_observations?: string;
      disease_information?: string;
      most_likely?: string;
      possible_diseases?: string[];
      confidence?: "low" | "medium" | "high";
      symptoms_detected?: string[];
      immediate_steps?: string[];
      prevention?: string[];
      consult_expert_when?: string;
      disclaimer?: string;
    };

    if (
      !parsed.most_likely ||
      !parsed.leaf_observations ||
      !parsed.disease_information ||
      !Array.isArray(parsed.possible_diseases) ||
      !Array.isArray(parsed.immediate_steps)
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
        await supabase.from("disease_checks").insert({
          user_id: user.id,
          crop,
          location,
          model_name: model,
          confidence: parsed.confidence ?? "medium",
          most_likely: parsed.most_likely,
          result_json: parsed,
        });
      }
    }

    return NextResponse.json({ result: parsed });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Disease detection failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
