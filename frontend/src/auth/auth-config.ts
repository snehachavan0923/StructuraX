export interface Auth0EnvConfig {
  domain: string;
  clientId: string;
  audience: string;
  redirectUri: string;
}

export function getAuth0EnvConfig(): Auth0EnvConfig {
  const domain = (import.meta.env.VITE_AUTH0_DOMAIN ?? "").trim();
  const clientId = (import.meta.env.VITE_AUTH0_CLIENT_ID ?? "").trim();
  const audience = (import.meta.env.VITE_AUTH0_AUDIENCE ?? "").trim();

  const configuredRedirect = (import.meta.env.VITE_AUTH0_REDIRECT_URI ?? "").trim();
  const browserOrigin = typeof window !== "undefined" ? window.location.origin : "";

  // Auth0 only accepts callback URLs registered verbatim in the dashboard, and the
  // callback has to land back on the origin that started the login (the PKCE
  // verifier lives in that origin's storage). So use the registered URL exactly as
  // configured instead of rewriting loopback hosts; ensureCanonicalAuthOrigin()
  // moves the browser onto it before a login round-trip begins.
  const redirectUri = configuredRedirect || browserOrigin || "http://localhost:5174";

  return {
    domain,
    clientId,
    audience,
    redirectUri,
  };
}

export function isAuth0Configured(config: Auth0EnvConfig = getAuth0EnvConfig()): boolean {
  return Boolean(config.domain && config.clientId && config.audience);
}

function isLoopbackHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

function effectivePort(url: URL): string {
  if (url.port) return url.port;
  return url.protocol === "https:" ? "443" : "80";
}

/**
 * Auth0 rejects any redirect_uri it was not configured with, so a login started on
 * a loopback alias (browsing http://127.0.0.1:5174 while only
 * http://localhost:5174 is registered) fails with "Callback URL mismatch". Even if
 * it were allowed, the callback would come back on a different origin and lose the
 * PKCE verifier. Move the browser onto the registered origin first.
 *
 * Returns true when a navigation has been triggered and the caller must stop.
 */
export function ensureCanonicalAuthOrigin(
  config: Auth0EnvConfig = getAuth0EnvConfig(),
): boolean {
  if (typeof window === "undefined" || !config.redirectUri) return false;

  let target: URL;
  try {
    target = new URL(config.redirectUri);
  } catch {
    return false;
  }

  if (target.origin === window.location.origin) return false;
  if (!isLoopbackHost(target.hostname) || !isLoopbackHost(window.location.hostname)) return false;
  if (target.protocol !== window.location.protocol) return false;
  if (effectivePort(target) !== effectivePort(new URL(window.location.href))) return false;

  const next = new URL(window.location.href);
  next.protocol = target.protocol;
  next.hostname = target.hostname;
  next.port = target.port;
  window.location.replace(next.toString());
  return true;
}

export function normalizeSafeReturnTo(returnTo?: string): string {
  if (returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
    return returnTo;
  }
  return "/dashboard";
}

export function buildGoogleLoginOptions(
  returnTo?: string,
  config: Auth0EnvConfig = getAuth0EnvConfig(),
) {
  return {
    authorizationParams: {
      connection: "google-oauth2",
      audience: config.audience,
      redirect_uri: config.redirectUri,
    },
    appState: {
      returnTo: normalizeSafeReturnTo(returnTo),
    },
  };
}
