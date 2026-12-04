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
  const isLoopbackAlias =
    typeof window !== "undefined" &&
    window.location.hostname === "127.0.0.1" &&
    configuredRedirect.startsWith("http://localhost:");

  const redirectUri = isLoopbackAlias
    ? browserOrigin
    : configuredRedirect || browserOrigin || "http://localhost:5174";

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
