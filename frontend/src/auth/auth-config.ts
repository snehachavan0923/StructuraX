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
  const redirectUri = (
    import.meta.env.VITE_AUTH0_REDIRECT_URI ??
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:5174")
  ).trim();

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

export function buildGoogleLoginOptions(returnTo?: string, config: Auth0EnvConfig = getAuth0EnvConfig()) {
  const safeReturnTo =
    returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")
      ? returnTo
      : "/dashboard";

  return {
    authorizationParams: {
      connection: "google-oauth2",
      audience: config.audience,
      redirect_uri: config.redirectUri,
    },
    appState: {
      returnTo: safeReturnTo,
    },
  };
}
