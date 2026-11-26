import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ApiError,
  apiClient,
  configureApiClient,
  resetApiClient,
  toQueryString,
} from "./api-client";

type FetchCall = { url: string; init: RequestInit };

function jsonResponse(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: body === undefined ? {} : { "content-type": "application/json" },
  });
}

describe("apiClient", () => {
  let calls: FetchCall[];
  let responses: ((call: FetchCall) => Response | Promise<Response>)[];

  beforeEach(() => {
    calls = [];
    responses = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        const call = { url, init };
        calls.push(call);
        const next = responses.shift();
        if (!next) throw new Error(`Unexpected request ${url}`);
        return next(call);
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetApiClient();
  });

  it("sends JSON with the bearer token and cookies, under /api/v1", async () => {
    configureApiClient({ getAccessToken: () => "token-1" });
    responses.push(() => jsonResponse(200, { id: "x" }));

    await expect(apiClient.post("/clients", { name: "Acme" })).resolves.toEqual({ id: "x" });

    const [{ url, init }] = calls;
    expect(url).toBe("/api/v1/clients");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer token-1");
    expect(new Headers(init.headers).get("content-type")).toBe("application/json");
    expect(init.body).toBe(JSON.stringify({ name: "Acme" }));
  });

  it("omits the authorization header when signed out", async () => {
    responses.push(() => jsonResponse(200, { status: "ok" }));
    await apiClient.get("/health");
    expect(new Headers(calls[0].init.headers).has("authorization")).toBe(false);
  });

  it("returns undefined for 204 responses", async () => {
    responses.push(() => jsonResponse(204));
    await expect(apiClient.delete("/clients/1")).resolves.toBeUndefined();
  });

  it("refreshes once for concurrent 401s, then replays each request", async () => {
    let token = "old";
    const onRefreshed = vi.fn((response: { accessToken: string }) => {
      token = response.accessToken;
    });
    configureApiClient({ getAccessToken: () => token, onRefreshed });

    let release!: () => void;
    const refreshGate = new Promise<void>((resolve) => (release = resolve));
    responses.push(
      () => jsonResponse(401, { statusCode: 401, message: "Unauthorized" }),
      () => jsonResponse(401, { statusCode: 401, message: "Unauthorized" }),
      async () => {
        await refreshGate;
        return jsonResponse(200, { accessToken: "new", expiresIn: 900, user: {} });
      },
      (call) => jsonResponse(200, { auth: new Headers(call.init.headers).get("authorization") }),
      (call) => jsonResponse(200, { auth: new Headers(call.init.headers).get("authorization") }),
    );

    const first = apiClient.get("/a");
    const second = apiClient.get("/b");
    await vi.waitFor(() => expect(calls).toHaveLength(3));
    release();

    await expect(first).resolves.toEqual({ auth: "Bearer new" });
    await expect(second).resolves.toEqual({ auth: "Bearer new" });
    expect(calls.filter((c) => c.url === "/api/v1/auth/refresh")).toHaveLength(1);
    expect(onRefreshed).toHaveBeenCalledTimes(1);
  });

  it("calls onUnauthorized and throws when the refresh fails", async () => {
    const onUnauthorized = vi.fn();
    configureApiClient({ getAccessToken: () => "old", onUnauthorized });
    responses.push(
      () => jsonResponse(401, { statusCode: 401, message: "Unauthorized" }),
      () => jsonResponse(401, { statusCode: 401, message: "Unauthorized" }),
    );

    await expect(apiClient.get("/a")).rejects.toMatchObject({ statusCode: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("does not try to refresh after a 401 from the auth endpoints themselves", async () => {
    responses.push(() => jsonResponse(401, { statusCode: 401, message: "Invalid credentials" }));
    await expect(apiClient.post("/auth/login", {})).rejects.toMatchObject({
      statusCode: 401,
      message: "Invalid credentials",
    });
    expect(calls).toHaveLength(1);
  });

  it("does refresh for /auth/me, which is not a credential endpoint", async () => {
    configureApiClient({ getAccessToken: () => "old", onRefreshed: vi.fn() });
    responses.push(
      () => jsonResponse(401, { statusCode: 401, message: "Unauthorized" }),
      () => jsonResponse(200, { accessToken: "new", expiresIn: 900, user: {} }),
      () => jsonResponse(200, { id: "me" }),
    );
    await expect(apiClient.get("/auth/me")).resolves.toEqual({ id: "me" });
    expect(calls.map((c) => c.url)).toEqual([
      "/api/v1/auth/me",
      "/api/v1/auth/refresh",
      "/api/v1/auth/me",
    ]);
  });

  it("maps the error body to ApiError, keeping validation details", async () => {
    responses.push(() =>
      jsonResponse(400, {
        statusCode: 400,
        error: "Bad Request",
        message: ["name should not be empty", "email must be an email"],
      }),
    );
    const error = await apiClient.post("/clients", {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      message: "name should not be empty",
      details: ["name should not be empty", "email must be an email"],
    });
  });

  it("reports an unreachable server as status 0", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    await expect(apiClient.get("/clients")).rejects.toMatchObject({
      statusCode: 0,
      message: "Cannot reach the server. Check your connection and try again.",
    });
  });
});

describe("toQueryString", () => {
  it("serialises list queries for the api conventions", () => {
    expect(
      toQueryString({
        page: 2,
        take: 50,
        q: "acme ltd",
        fields: ["id", "name"],
        status: { in: ["sent", "partial"] },
        dueDate: { gte: "2026-01-01", lte: "2026-12-31" },
        archived: false,
        skip: undefined,
        empty: null,
      }),
    ).toBe(
      "?page=2&take=50&q=acme+ltd&fields=id%2Cname&status%5Bin%5D=sent%2Cpartial&dueDate%5Bgte%5D=2026-01-01&dueDate%5Blte%5D=2026-12-31&archived=false",
    );
  });

  it("returns an empty string when there is nothing to send", () => {
    expect(toQueryString({})).toBe("");
    expect(toQueryString(undefined)).toBe("");
  });
});
