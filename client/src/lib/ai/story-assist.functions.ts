import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const draftStoryFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ story: z.string().trim().min(5).max(4000), projectType: z.string().nullable(), context: z.string().max(2000).nullable() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: staff } = await (context.supabase as any).rpc("is_staff", { _user_id: context.userId });
    if (!staff) return { ok: false as const, error: "Only Tekrem staff can use AI drafting." };
    const { draftStory, AiError } = await import("./story-assist.server");
    try {
      return { ok: true as const, draft: await draftStory(data) };
    } catch (e) {
      return { ok: false as const, error: e instanceof AiError ? e.message : "AI drafting failed. Please try again." };
    }
  });
