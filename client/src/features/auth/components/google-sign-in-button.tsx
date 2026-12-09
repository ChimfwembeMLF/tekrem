/**
 * Google Identity Services sign-in button. Loads the GIS script once, renders the
 * official button, and forwards the returned credential (ID token) to POST /auth/google.
 * Prefers the admin-configured client ID from GET /integrations/public-config, falling back
 * to `VITE_GOOGLE_CLIENT_ID`. Renders nothing when neither is set.
 */
import { useEffect, useRef, useState } from "react";

import { apiClient } from "@/lib/api-client";

const GIS_SRC = "https://accounts.google.com/gsi/client";

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGis(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Google sign-in"));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export function GoogleSignInButton({
  onCredential,
  disabled,
}: {
  onCredential: (idToken: string) => void;
  disabled?: boolean;
}) {
  const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  const [clientId, setClientId] = useState<string | undefined>(envClientId);
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  // Resolve the admin-configured client ID; keep the env value as a fallback.
  useEffect(() => {
    let cancelled = false;
    apiClient
      .get<{ googleClientId: string | null }>("/integrations/public-config")
      .then((cfg) => {
        if (!cancelled && cfg.googleClientId) setClientId(cfg.googleClientId);
      })
      .catch(() => {
        // Leave the env fallback in place.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!clientId || !containerRef.current) return;
    let cancelled = false;
    loadGis()
      .then(() => {
        if (cancelled || !containerRef.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => callbackRef.current(response.credential),
        });
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: "outline",
          size: "large",
          width: 320,
          text: "continue_with",
        });
      })
      .catch(() => {
        // Script blocked or offline: leave the slot empty.
      });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  if (!clientId) return null;

  return (
    <div
      ref={containerRef}
      aria-disabled={disabled}
      className={disabled ? "pointer-events-none opacity-60" : undefined}
    />
  );
}
