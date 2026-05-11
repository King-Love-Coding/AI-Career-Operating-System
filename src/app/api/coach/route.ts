import { db } from "@/db";
import { coachConversations, coachMessages } from "@/db/schema";
import {
  buildCoachPrompt,
  defaultAssessment,
  generateFallbackCoachReply,
  getCareerRecommendations,
  type AssessmentInput,
  type RecommendationResult,
} from "@/lib/recommendation-engine";

export const dynamic = "force-dynamic";

type ChatCompletionResponse = {
  choices?: Array<{ message?: { content?: string } }>;
};

async function callChatCompletions({ apiKey, baseUrl, model, prompt }: { apiKey: string; baseUrl: string; model: string; prompt: string }) {
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "You are a warm, honest, expert AI career coach for students in India and globally." },
        { role: "user", content: prompt },
      ],
      temperature: 0.65,
      max_tokens: 700,
    }),
    signal: AbortSignal.timeout(14000),
  });

  if (!response.ok) throw new Error(`AI provider error: ${response.status}`);
  const data = (await response.json()) as ChatCompletionResponse;
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("AI provider returned empty content");
  return content;
}

async function getProviderReply(prompt: string) {
  const preferred = process.env.AI_PROVIDER?.toLowerCase();
  const providers = [
    {
      name: "openai",
      enabled: Boolean(process.env.OPENAI_API_KEY),
      apiKey: process.env.OPENAI_API_KEY ?? "",
      baseUrl: "https://api.openai.com/v1",
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    },
    {
      name: "gemini",
      enabled: Boolean(process.env.GEMINI_API_KEY),
      apiKey: process.env.GEMINI_API_KEY ?? "",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      model: process.env.GEMINI_MODEL ?? "gemini-2.0-flash",
    },
  ].sort((a, b) => (a.name === preferred ? -1 : b.name === preferred ? 1 : 0));

  for (const provider of providers) {
    if (!provider.enabled) continue;
    try {
      const reply = await callChatCompletions({ apiKey: provider.apiKey, baseUrl: provider.baseUrl, model: provider.model, prompt });
      return { reply, provider: provider.name };
    } catch (error) {
      console.warn(`${provider.name} coach call failed`, error);
    }
  }

  return null;
}

async function persistConversation(message: string, reply: string, provider: string) {
  try {
    const conversation = await db
      .insert(coachConversations)
      .values({ title: message.slice(0, 120), summary: `Provider: ${provider}` })
      .returning({ id: coachConversations.id });
    const conversationId = conversation[0]?.id;
    if (!conversationId) return;

    await db.insert(coachMessages).values([
      { conversationId, role: "user", content: message },
      { conversationId, role: "assistant", content: reply, metadata: { provider } },
    ]);
  } catch (error) {
    console.warn("Coach conversation persistence skipped", error);
  }
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    message?: string;
    assessment?: AssessmentInput;
    recommendations?: RecommendationResult;
  };

  const message = typeof body.message === "string" && body.message.trim() ? body.message.trim() : "Which career should I choose?";
  const assessment = body.assessment ?? defaultAssessment;
  const recommendations = body.recommendations ?? getCareerRecommendations(assessment, 3);
  const prompt = buildCoachPrompt(message, recommendations);

  const providerReply = await getProviderReply(prompt);
  const reply = providerReply?.reply ?? generateFallbackCoachReply(message, assessment);
  const provider = providerReply?.provider ?? "deterministic-fallback";

  await persistConversation(message, reply, provider);

  return Response.json({ ok: true, reply, provider });
}
