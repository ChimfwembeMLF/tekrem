import { Injectable, Logger } from '@nestjs/common';

import { IntegrationSettingsService } from '../integration-settings/integration-settings.service';

export interface RepoContext {
  repo: string; // owner/repo
  description?: string | null;
  defaultBranch: string;
  readme?: string;
  tree: string[];
  keyFiles: { path: string; content: string }[];
  commits: string[];
}

const KEY_FILES = [
  'package.json',
  'pnpm-workspace.yaml',
  'tsconfig.json',
  'docker-compose.yml',
  'Dockerfile',
  'requirements.txt',
  'pyproject.toml',
  'go.mod',
  'Cargo.toml',
  'pom.xml',
  'composer.json',
];

/**
 * Reads a public or private GitHub repository (token from integration settings) and distils it
 * into a compact context the AI can ground documentation on: description, file tree, a few key
 * manifest files, the README and recent commit subjects. All calls fail soft (return null/empty).
 */
@Injectable()
export class GithubService {
  private readonly logger = new Logger(GithubService.name);
  private readonly timeoutMs = 15_000;

  constructor(private readonly settings: IntegrationSettingsService) {}

  /** Extract `{ owner, repo }` from a GitHub URL or `owner/repo` string. */
  parseRepo(url?: string | null): { owner: string; repo: string } | null {
    if (!url) return null;
    const m = url
      .trim()
      .match(
        /(?:github\.com[/:])?([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/#?].*)?$/i,
      );
    if (!m) return null;
    const owner = m[1];
    const repo = m[2];
    if (!owner || !repo || owner.toLowerCase() === 'github.com') return null;
    return { owner, repo };
  }

  private async baseUrl(): Promise<string> {
    return (
      (await this.settings.resolve('github.apiBaseUrl')) ||
      'https://api.github.com'
    );
  }

  private async headers(raw = false): Promise<Record<string, string>> {
    const token = await this.settings.resolve('github.token');
    const h: Record<string, string> = {
      Accept: raw
        ? 'application/vnd.github.raw'
        : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'tekrem-erp',
    };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }

  private async get(path: string, raw = false): Promise<Response | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      return await fetch(`${await this.baseUrl()}${path}`, {
        headers: await this.headers(raw),
        signal: controller.signal,
      });
    } catch (e) {
      this.logger.warn(`GitHub GET ${path} failed: ${String(e)}`);
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  /** Fetch a compact context for the repo at `repoUrl`. Returns null when unreadable. */
  async fetchRepoContext(repoUrl?: string | null): Promise<RepoContext | null> {
    const parsed = this.parseRepo(repoUrl);
    if (!parsed) return null;
    const slug = `${parsed.owner}/${parsed.repo}`;

    const repoRes = await this.get(`/repos/${slug}`);
    if (!repoRes || !repoRes.ok) {
      if (repoRes)
        this.logger.warn(`GitHub repo ${slug}: HTTP ${repoRes.status}`);
      return null;
    }
    const repoJson = (await repoRes.json().catch(() => null)) as {
      default_branch?: string;
      description?: string | null;
    } | null;
    const defaultBranch = repoJson?.default_branch || 'main';

    let readme: string | undefined;
    const readmeRes = await this.get(`/repos/${slug}/readme`, true);
    if (readmeRes?.ok) readme = (await readmeRes.text()).slice(0, 8000);

    let tree: string[] = [];
    const treeRes = await this.get(
      `/repos/${slug}/git/trees/${defaultBranch}?recursive=1`,
    );
    if (treeRes?.ok) {
      const tj = (await treeRes.json().catch(() => null)) as {
        tree?: { type: string; path: string }[];
      } | null;
      tree = (tj?.tree ?? [])
        .filter((n) => n.type === 'blob')
        .map((n) => n.path)
        .slice(0, 300);
    }

    const keyFiles: { path: string; content: string }[] = [];
    for (const path of KEY_FILES) {
      if (!tree.includes(path)) continue;
      const fileRes = await this.get(`/repos/${slug}/contents/${path}`, true);
      if (fileRes?.ok)
        keyFiles.push({ path, content: (await fileRes.text()).slice(0, 4000) });
      if (keyFiles.length >= 4) break;
    }

    let commits: string[] = [];
    const commitsRes = await this.get(`/repos/${slug}/commits?per_page=15`);
    if (commitsRes?.ok) {
      const cj = (await commitsRes.json().catch(() => null)) as
        | { commit?: { message?: string } }[]
        | null;
      commits = (cj ?? [])
        .map((c) => (c.commit?.message ?? '').split('\n')[0])
        .filter(Boolean)
        .slice(0, 15);
    }

    return {
      repo: slug,
      description: repoJson?.description ?? null,
      defaultBranch,
      readme,
      tree,
      keyFiles,
      commits,
    };
  }

  /** Normalise any accepted repo reference to a canonical https URL, or null. */
  normalizeUrl(repoUrl?: string | null): string | null {
    const parsed = this.parseRepo(repoUrl);
    return parsed ? `https://github.com/${parsed.owner}/${parsed.repo}` : null;
  }

  /** Lightweight repo lookup for the connect/verify UI. Returns null when unreadable. */
  async repoInfo(repoUrl?: string | null): Promise<{
    repo: string;
    defaultBranch: string;
    private: boolean;
    htmlUrl: string;
    description: string | null;
  } | null> {
    const parsed = this.parseRepo(repoUrl);
    if (!parsed) return null;
    const slug = `${parsed.owner}/${parsed.repo}`;
    const res = await this.get(`/repos/${slug}`);
    if (!res || !res.ok) return null;
    const j = (await res.json().catch(() => null)) as {
      default_branch?: string;
      private?: boolean;
      html_url?: string;
      description?: string | null;
    } | null;
    return {
      repo: slug,
      defaultBranch: j?.default_branch ?? 'main',
      private: !!j?.private,
      htmlUrl: j?.html_url ?? `https://github.com/${slug}`,
      description: j?.description ?? null,
    };
  }

  /** Flatten the context into a compact prompt string for the model (bounded length). */
  toPromptContext(ctx: RepoContext): string {
    const parts: string[] = [
      `Repository: ${ctx.repo} (branch ${ctx.defaultBranch})`,
    ];
    if (ctx.description) parts.push(`Description: ${ctx.description}`);
    if (ctx.commits.length)
      parts.push(`Recent commits:\n- ${ctx.commits.join('\n- ')}`);
    if (ctx.tree.length)
      parts.push(
        `File tree (${ctx.tree.length} paths):\n${ctx.tree.join('\n')}`,
      );
    for (const f of ctx.keyFiles) parts.push(`--- ${f.path} ---\n${f.content}`);
    if (ctx.readme) parts.push(`--- README ---\n${ctx.readme}`);
    return parts.join('\n\n').slice(0, 24000);
  }
}
