import type { ApiErrorBody, QueryParams } from "./api-types";

/**
 * The only HTTP client in the app (Constitution III). Components and hooks never call
 * `fetch` directly. It attaches the access token, refreshes it once on a 401 (a single
 * request shared by concurrent callers) and replays the failed request, and turns every
 * failure into an `ApiError`.
 */

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || "/api/v1";
const REFRESH_PATH = "/auth/refresh";
/** Endpoints whose 401 means "bad credentials", not "expired token": never refresh for them. */
const CREDENTIAL_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/verify-email",
  "/auth/resend-verification",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/google",
  REFRESH_PATH,
  "/auth/logout",
];
const UNREACHABLE = "Cannot reach the server. Check your connection and try again.";

export class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
    /** Every validation message when the api returned several (400). */
    readonly details: string[] = [message],
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Network failure or api down: show the "service unavailable" state. */
  get isUnavailable(): boolean {
    return this.statusCode === 0 || this.statusCode === 502 || this.statusCode === 503;
  }
}

export interface RefreshResponse {
  accessToken: string;
  expiresIn: number;
  user: unknown;
}

export interface ApiClientConfig {
  getAccessToken?: () => string | null;
  /** Receives the new session after a successful silent refresh. */
  onRefreshed?: (response: RefreshResponse) => void;
  /** Called once when the session cannot be renewed. */
  onUnauthorized?: () => void;
}

let config: ApiClientConfig = {};
let refreshInFlight: Promise<boolean> | null = null;

export function configureApiClient(next: ApiClientConfig): void {
  config = { ...config, ...next };
}

/** Test helper: forget every registered callback. */
export function resetApiClient(): void {
  config = {};
  refreshInFlight = null;
}

/** Serialises a list query: arrays become comma lists, operators become `field[op]`. */
export function toQueryString(params: QueryParams | undefined): string {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      search.append(key, value.join(","));
    } else if (typeof value === "object") {
      for (const [op, opValue] of Object.entries(value)) {
        if (opValue === undefined || opValue === null) continue;
        search.append(
          `${key}[${op}]`,
          Array.isArray(opValue) ? opValue.join(",") : String(opValue),
        );
      }
    } else {
      search.append(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

async function toApiError(response: Response): Promise<ApiError> {
  let body: Partial<ApiErrorBody> | undefined;
  try {
    body = (await response.json()) as Partial<ApiErrorBody>;
  } catch {
    body = undefined;
  }
  const messages = Array.isArray(body?.message)
    ? body.message
    : [body?.message || response.statusText || "Request failed"];
  return new ApiError(response.status, messages[0], messages);
}

async function send(
  method: string,
  path: string,
  body: unknown,
  withAuth: boolean,
): Promise<Response> {
  const headers = new Headers({ accept: "application/json" });
  if (body !== undefined) headers.set("content-type", "application/json");
  const token = withAuth ? config.getAccessToken?.() : null;
  if (token) headers.set("authorization", `Bearer ${token}`);
  try {
    return await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      credentials: "include",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, UNREACHABLE);
  }
}

/** Renews the access token from the HttpOnly refresh cookie. Concurrent callers share one call. */
function refreshSession(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    try {
      const response = await send("POST", REFRESH_PATH, undefined, false);
      if (!response.ok) return false;
      config.onRefreshed?.((await response.json()) as RefreshResponse);
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response = await send(method, path, body, true);

  if (response.status === 401 && !CREDENTIAL_PATHS.includes(path)) {
    if (await refreshSession()) {
      response = await send(method, path, body, true);
    }
    if (response.status === 401) {
      config.onUnauthorized?.();
    }
  }

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const apiClient = {
  get: <T>(path: string, query?: QueryParams) =>
    request<T>("GET", `${path}${toQueryString(query)}`),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body),
  delete: <T = void>(path: string) => request<T>("DELETE", path),
  /** Renews the session from the refresh cookie (used once on app start). */
  refreshSession,
};
