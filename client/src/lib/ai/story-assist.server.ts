import { createOpenAI } from "@ai-sdk/openai";
import { NoObjectGeneratedError, Output, streamText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayRunIdFetch } from "./run-id.server";

const GATEWAY = "https://ai.gateway.lovable.dev/v1";
const MODEL = "openai/gpt-6-astra";
const FIB = [1, 2, 3, 5, 8, 13, 21];

const schema = z.object({
  refined_story: z.string(),
  acceptance_criteria: z.array(z.string()),
  story_points: z.number(),
  rationale: z.string(),
  risks: z.array(z.string()),
});

export type StoryDraft = z.infer<typeof schema>;

export class AiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function draftStory(input: { story: string; projectType?: string | null; context?: string | null }): Promise<StoryDraft> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new AiError("AI is not configured for this app.", 401);
  const runIdFetch = createLovableAiGatewayRunIdFetch();
  const provider = createOpenAI({
    baseURL: GATEWAY,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  const result = streamText({
    model: provider.responses(MODEL),
    instructions:
      "You are a senior agile delivery lead at an IT services company. Turn the backlog item into a clear user story " +
      "('As a <role>, I want <goal>, so that <benefit>'), write 3-7 testable acceptance criteria in Given/When/Then form, " +
      "and estimate relative story points on the Fibonacci scale (1, 2, 3, 5, 8, 13, 21). Explain the estimate in one or two " +
      "sentences and list up to 3 risks or open questions. Be concise and specific; do not invent features the story does not imply.",
    messages: [
      {
        role: "user",
        content: `Project type: ${input.projectType ?? "unspecified"}\n${input.context ? `Extra context: ${input.context}\n` : ""}Backlog item:\n${input.story}`,
      },
    ],
    output: Output.object({ schema }),
    maxRetries: 0,
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  });

  try {
    const out = await result.output;
    const pts = FIB.reduce((best, f) => (Math.abs(f - out.story_points) < Math.abs(best - out.story_points) ? f : best), 8);
    return {
      ...out,
      story_points: pts,
      acceptance_criteria: out.acceptance_criteria.slice(0, 8),
      risks: out.risks.slice(0, 3),
    };
  } catch (e: any) {
    if (NoObjectGeneratedError.isInstance(e)) throw new AiError("The AI reply couldn't be read. Please try again.", 502);
    const status = Number(e?.statusCode ?? e?.status ?? e?.cause?.statusCode ?? 500);
    if (status === 402) throw new AiError("AI credits have run out. Add credits to the workspace to keep using AI drafting.", 402);
    if (status === 429) throw new AiError("The AI is busy right now. Wait a minute and try again.", 429);
    if (status === 403) throw new AiError(e?.message ?? "AI access is blocked for this workspace.", 403);
    console.error("story draft failed", e);
    throw new AiError("AI drafting failed. Please try again.", status);
  }
}
