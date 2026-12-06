import { useEffect, useState } from "react";
import { authApi } from "../api/endpoints";

// Shared across every component that needs the client id, so a page
// rendering several Google controls only hits GET /auth/google/ once.
let clientIdPromise: Promise<string> | null = null;

function fetchGoogleClientId(): Promise<string> {
  clientIdPromise ??= authApi
    .googleConfig()
    .then((config) => config.client_id)
    .catch(() => {
      // Google sign-in is an optional enhancement -- treat a failed lookup
      // as "not configured", but don't cache the failure: the next mount retries.
      clientIdPromise = null;
      return "";
    });
  return clientIdPromise;
}

/** Google OAuth client id from GET /auth/google/, or null while loading /
 * when Google sign-in isn't configured / the lookup failed. */
export function useGoogleClientId(): string | null {
  const [clientId, setClientId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchGoogleClientId().then((id) => {
      if (!cancelled) setClientId(id || null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return clientId;
}
