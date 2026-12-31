import * as React from "react";
import { Auth0Provider, useAuth0, type AppState } from "@auth0/auth0-react";
import { useNavigate } from "react-router-dom";
import {
  buildGoogleLoginOptions,
  ensureCanonicalAuthOrigin,
  getAuth0EnvConfig,
  isAuth0Configured,
} from "./auth-config";
import {
  fetchCurrentStudent,
  fetchMyProgress,
  registerAccessTokenProvider,
  registerUnauthorizedHandler,
  syncCurrentStudentProfile,
  type StudentProfileResponse,
} from "../lib/api";
import { useProgressStore } from "../stores/progress-store";
import { useStudyTimerStore } from "../stores/study-timer-store";

export interface AuthUserSummary {
  sub?: string;
  name?: string;
  email?: string;
  email_verified?: boolean;
  picture?: string;
}

export interface AuthSessionValue {
  isConfigured: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUserSummary | undefined;
  studentProfile: StudentProfileResponse | null;
  error: Error | null;
  authErrorNotice: string | null;
  loginWithGoogle: (returnTo?: string) => Promise<void>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
  clearAuthError: () => void;
}

const DEFAULT_AUTH_SESSION: AuthSessionValue = {
  isConfigured: false,
  isAuthenticated: false,
  isLoading: false,
  user: undefined,
  studentProfile: null,
  error: null,
  authErrorNotice: null,
  loginWithGoogle: async () => undefined,
  logout: async () => undefined,
  getAccessToken: async () => null,
  clearAuthError: () => undefined,
};

export const AuthSessionContext = React.createContext<AuthSessionValue>(DEFAULT_AUTH_SESSION);

export function useAuthSession(): AuthSessionValue {
  return React.useContext(AuthSessionContext);
}

function Auth0SessionBridge({ children }: { children: React.ReactNode }) {
  const {
    isAuthenticated,
    isLoading,
    user,
    error,
    loginWithRedirect,
    logout: auth0Logout,
    getAccessTokenSilently,
  } = useAuth0();
  const config = React.useMemo(() => getAuth0EnvConfig(), []);
  const [studentProfile, setStudentProfile] = React.useState<StudentProfileResponse | null>(null);
  const [authErrorNotice, setAuthErrorNotice] = React.useState<string | null>(null);
  const syncedSubRef = React.useRef<string | null>(null);

  const getAccessToken = React.useCallback(async (): Promise<string | null> => {
    if (!isAuthenticated) {
      return null;
    }
    try {
      const token = await getAccessTokenSilently({
        authorizationParams: {
          audience: config.audience,
        },
      });
      return token || null;
    } catch {
      return null;
    }
  }, [config.audience, getAccessTokenSilently, isAuthenticated]);

  React.useEffect(() => {
    registerAccessTokenProvider(getAccessToken);
    registerUnauthorizedHandler((status) => {
      if (status === 401) {
        setAuthErrorNotice("Your session could not be verified. Please sign in again with Google.");
      } else if (status === 403) {
        setAuthErrorNotice("You do not have permission to access that resource.");
      }
    });
    return () => {
      registerAccessTokenProvider(null);
      registerUnauthorizedHandler(null);
    };
  }, [getAccessToken]);

  React.useEffect(() => {
    if (error) {
      setAuthErrorNotice(error.message || "Google sign-in could not be completed.");
    }
  }, [error]);

  React.useEffect(() => {
    let cancelled = false;

    if (isLoading) {
      return () => {
        cancelled = true;
      };
    }

    if (!isAuthenticated || !user?.sub) {
      syncedSubRef.current = null;
      setStudentProfile(null);
      useProgressStore.getState().clearAuthenticatedSession();
      return () => {
        cancelled = true;
      };
    }

    if (syncedSubRef.current === user.sub) {
      return () => {
        cancelled = true;
      };
    }

    useProgressStore.getState().beginAuthenticatedStudentSwitch(user.sub);
    syncedSubRef.current = user.sub;

    (async () => {
      try {
        const profile =
          user.email || user.name || user.picture
            ? await syncCurrentStudentProfile({
                email: user.email,
                email_verified: user.email_verified,
                name: user.name,
                picture: user.picture,
              })
            : await fetchCurrentStudent();

        const snapshot = await fetchMyProgress();
        if (!cancelled) {
          setStudentProfile(profile);
          setAuthErrorNotice(null);
          useProgressStore.getState().hydrateForAuthenticatedStudent(profile.auth0_sub, snapshot);
        }
      } catch {
        if (!cancelled) {
          syncedSubRef.current = null;
          useProgressStore.getState().setHydrationStatus(
            "error",
            "Could not restore persisted learning data. Please retry.",
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isLoading, user]);

  const loginWithGoogle = React.useCallback(
    async (returnTo?: string) => {
      setAuthErrorNotice(null);
      // Browsing a loopback alias of the registered callback URL: relocate first,
      // otherwise Auth0 answers with "Callback URL mismatch".
      if (ensureCanonicalAuthOrigin(config)) return;
      await loginWithRedirect(buildGoogleLoginOptions(returnTo, config));
    },
    [config, loginWithRedirect],
  );

  const logout = React.useCallback(async () => {
    await useStudyTimerStore.getState().resetForLogout();
    syncedSubRef.current = null;
    setStudentProfile(null);
    setAuthErrorNotice(null);
    useProgressStore.getState().clearAuthenticatedSession();
    await auth0Logout({
      logoutParams: {
        returnTo: config.redirectUri,
      },
    });
  }, [auth0Logout, config.redirectUri]);

  const value = React.useMemo<AuthSessionValue>(
    () => ({
      isConfigured: true,
      isAuthenticated,
      isLoading,
      user: user
        ? {
            sub: user.sub,
            name: user.name,
            email: user.email,
            email_verified: user.email_verified,
            picture: user.picture,
          }
        : undefined,
      studentProfile,
      error: error ?? null,
      authErrorNotice,
      loginWithGoogle,
      logout,
      getAccessToken,
      clearAuthError: () => setAuthErrorNotice(null),
    }),
    [
      authErrorNotice,
      error,
      getAccessToken,
      isAuthenticated,
      isLoading,
      loginWithGoogle,
      logout,
      studentProfile,
      user,
    ],
  );

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function Auth0ProviderWithNavigate({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const config = React.useMemo(() => getAuth0EnvConfig(), []);
  const configured = isAuth0Configured(config);

  const handleRedirectCallback = React.useCallback(
    (appState?: AppState) => {
      const target =
        typeof appState?.returnTo === "string" &&
        appState.returnTo.startsWith("/") &&
        !appState.returnTo.startsWith("//")
          ? appState.returnTo
          : "/dashboard";
      navigate(target, { replace: true });
    },
    [navigate],
  );

  if (!configured) {
    return (
      <AuthSessionContext.Provider value={DEFAULT_AUTH_SESSION}>
        {children}
      </AuthSessionContext.Provider>
    );
  }

  return (
    <Auth0Provider
      domain={config.domain}
      clientId={config.clientId}
      authorizationParams={{
        redirect_uri: config.redirectUri,
        audience: config.audience,
        scope: "openid profile email",
      }}
      cacheLocation="localstorage"
      useRefreshTokens={true}
      onRedirectCallback={handleRedirectCallback}
    >
      <Auth0SessionBridge>{children}</Auth0SessionBridge>
    </Auth0Provider>
  );
}
