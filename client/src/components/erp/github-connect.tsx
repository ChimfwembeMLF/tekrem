import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Github, Check, Loader2, Link2, Unplug, ExternalLink, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { apiClient, ApiError } from "@/lib/api-client";

type RepoInfo = {
  repo: string;
  defaultBranch: string;
  private: boolean;
  htmlUrl: string;
  description: string | null;
};
type Status = {
  repoUrl: string | null;
  connected: boolean;
  verified: boolean;
  info: RepoInfo | null;
};

export function GithubConnect({
  projectId,
  onChange,
}: {
  projectId: string;
  onChange?: () => void;
}) {
  const qc = useQueryClient();
  const [url, setUrl] = useState("");
  const statusQuery = useQuery({
    queryKey: ["github-status", projectId],
    queryFn: () => apiClient.get<Status>(`/projects/${projectId}/github`),
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["github-status", projectId] });
    onChange?.();
  };

  const connect = useMutation({
    mutationFn: () =>
      apiClient.post<Status>(`/projects/${projectId}/github`, { repoUrl: url.trim() }),
    onSuccess: (s) => {
      setUrl("");
      refresh();
      toast.success(
        s.verified
          ? `Connected to ${s.info?.repo}`
          : "Repository linked — GitHub couldn't verify it (check the URL, or add a token for private repos).",
      );
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not connect"),
  });

  const disconnect = useMutation({
    mutationFn: () => apiClient.delete(`/projects/${projectId}/github`),
    onSuccess: () => {
      refresh();
      toast.success("Disconnected from GitHub");
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not disconnect"),
  });

  const s = statusQuery.data;
  const connected = !!(s?.connected && s.repoUrl);
  const link = s?.info?.htmlUrl ?? s?.repoUrl ?? "#";

  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-muted">
          <Github className="h-4 w-4" />
        </span>

        {statusQuery.isLoading ? (
          <span className="text-sm text-muted-foreground">Checking GitHub…</span>
        ) : connected ? (
          <>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate text-sm font-medium hover:underline"
                >
                  {s?.info?.repo ?? s?.repoUrl}
                </a>
                {s?.verified ? (
                  <Badge variant="secondary" className="gap-1 text-[10px]">
                    <Check className="h-3 w-3" />
                    {s.info?.private ? "Private" : "Public"}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="gap-1 text-[10px] text-amber-600">
                    <AlertTriangle className="h-3 w-3" />
                    Unverified
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {s?.verified
                  ? `Default branch ${s.info?.defaultBranch} · grounds AI-assisted documentation.`
                  : "Linked, but GitHub couldn't confirm access. For private repos, add a token under Settings → Integrations."}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <a href={link} target="_blank" rel="noreferrer">
                  <ExternalLink className="mr-1 h-3.5 w-3.5" />
                  Open
                </a>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => disconnect.mutate()}
                disabled={disconnect.isPending}
                className="text-destructive hover:text-destructive"
              >
                {disconnect.isPending ? (
                  <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Unplug className="mr-1 h-3.5 w-3.5" />
                )}
                Disconnect
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="min-w-0">
              <p className="text-sm font-medium">Connect this project to GitHub</p>
              <p className="text-xs text-muted-foreground">
                Link a repository to ground AI-assisted documentation in the real code.
              </p>
            </div>
            <form
              className="ml-auto flex w-full items-center gap-2 sm:w-auto"
              onSubmit={(e) => {
                e.preventDefault();
                if (url.trim()) connect.mutate();
              }}
            >
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://github.com/org/repo"
                className="h-9 min-w-56"
              />
              <Button type="submit" size="sm" disabled={connect.isPending || !url.trim()}>
                {connect.isPending ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <Link2 className="mr-1 h-4 w-4" />
                )}
                Connect
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
