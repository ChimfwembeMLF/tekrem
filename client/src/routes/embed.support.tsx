import { createFileRoute } from "@tanstack/react-router";
import { SupportPanel } from "@/components/support/support-panel";

interface EmbedSearch {
  source?: string;
  category?: string;
  color?: string;
  title?: string;
}

export const Route = createFileRoute("/embed/support")({
  validateSearch: (search: Record<string, unknown>): EmbedSearch => ({
    source: typeof search.source === "string" ? search.source : undefined,
    category: typeof search.category === "string" ? search.category : undefined,
    color: typeof search.color === "string" ? search.color : undefined,
    title: typeof search.title === "string" ? search.title : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Support — Tekrem" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SupportEmbed,
});

function SupportEmbed() {
  const { source, category, color, title } = Route.useSearch();
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-card p-5">
        <SupportPanel source={source} category={category} accent={color || undefined} title={title} />
      </div>
    </div>
  );
}
