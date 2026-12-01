import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * AI story drafting is disabled: the previous implementation ran on Supabase auth + a direct
 * Anthropic call in a server function, both removed with Supabase. Re-enable by adding an
 * endpoint to the NestJS API (it already holds ANTHROPIC_API_KEY) and calling it here.
 */
export const draftStoryFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        story: z.string().trim().min(5).max(4000),
        projectType: z.string().nullable(),
        context: z.string().max(2000).nullable(),
      })
      .parse(d),
  )
  .handler(
    async (): Promise<
      | {
          ok: true;
          draft: {
            refined_story: string;
            acceptance_criteria: string[];
            story_points: number;
            rationale: string;
            risks: string[];
          };
        }
      | { ok: false; error: string }
    > => ({ ok: false, error: "AI drafting is temporarily unavailable." }),
  );
