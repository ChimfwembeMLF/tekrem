import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

/**
 * Where to forward `/api` requests when this web server is the single entry point (no
 * reverse proxy in front). Mirrors the dev Vite proxy (`/api` → API_PROXY_TARGET). When a
 * reverse proxy such as the bundled nginx already routes `/api` to NestJS, `/api` never
 * reaches this server and this stays dormant. Set it on the web container, e.g.
 * API_UPSTREAM=http://api:3000 (Docker) or http://localhost:3000 (local).
 */
const API_UPSTREAM = (process.env.API_UPSTREAM ?? process.env.API_PROXY_TARGET ?? "").replace(
  /\/+$/,
  "",
);

async function proxyApi(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const target = `${API_UPSTREAM}${incoming.pathname}${incoming.search}`;
  const headers = new Headers(request.headers);
  headers.set("host", new URL(API_UPSTREAM).host);
  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  try {
    return await fetch(target, {
      method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: "manual",
    });
  } catch (error) {
    console.error(`API proxy to ${API_UPSTREAM} failed`, error);
    return Response.json({ error: "API upstream unreachable" }, { status: 502 });
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    if (API_UPSTREAM && new URL(request.url).pathname.startsWith("/api/")) {
      return proxyApi(request);
    }
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
