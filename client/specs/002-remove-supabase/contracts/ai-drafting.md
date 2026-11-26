# Contract: AI Story Drafting

Module: `api/src/modules/ai`. Replaces `client/src/lib/ai/story-assist.*` (TanStack server
function + Lovable AI gateway). Design: research R11.

## Endpoint

`POST /ai/story-drafts` (access: **staff**)

Request (`CreateStoryDraftDto`):

| Field | Type | Rule |
|---|---|---|
| story | string | trimmed, 5–4000 chars |
| projectType | `ProjectType` \| null | enum `project_type` |
| context | string \| null | ≤ 2000 chars |

Response 200 (`StoryDraftDto`):

```json
{
  "refinedStory": "As a …, I want …, so that …",
  "acceptanceCriteria": ["Given … When … Then …"],
  "storyPoints": 5,
  "rationale": "…",
  "risks": ["…"]
}
```

| Status | When | Message |
|---|---|---|
| 403 | caller is not staff | `Only Tekrem staff can use AI drafting.` (same text as today) |
| 502 | provider error, refusal, or output that fails the schema | `AI drafting failed. Please try again.` |
| 503 | `ANTHROPIC_API_KEY` is not configured | `AI is not configured for this app.` |

## Provider details (implementation guidance)

- SDK: `@anthropic-ai/sdk`. Call `client.messages.parse({ model, max_tokens: 16000, system,
  messages, output_config: { effort: "low", format: zodOutputFormat(StoryDraftSchema) } })`.
- Model: `AI_MODEL` env var, default `claude-opus-5-5`.
- Schema: `storyPoints` must be one of `1,2,3,5,8,13,21`, `acceptanceCriteria` has 3–7 items,
  and `risks` has at most 3.
- Check `stop_reason === "refusal"` and `parsed_output === null` before reading the output.
  Both map to 502.
- System prompt: carried over word for word from `story-assist.server.ts` `instructions`.
- Env: `ANTHROPIC_API_KEY` is optional in `env.validation.ts`. When it is unset the endpoint
  returns 503.
