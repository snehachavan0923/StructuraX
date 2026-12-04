import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Auth0ProviderWithNavigate, useAuthSession } from "../auth/Auth0ProviderWithNavigate";
import { ProtectedRoute } from "../auth/ProtectedRoute";
import { buildGoogleLoginOptions } from "../auth/auth-config";
import { AppHeader } from "../components/layout/AppHeader";
import { DashboardLayout } from "../components/layout/DashboardLayout";
import { PublicLayout } from "../components/layout/PublicLayout";
import DashboardPage from "../pages/DashboardPage";
import HomePage from "../pages/HomePage";
import ProfilePage from "../pages/ProfilePage";
import { apiClient, fetchCurrentStudent } from "../lib/api";
import { useProgressStore } from "../stores/progress-store";

const mockLoginWithRedirect = vi.fn().mockResolvedValue(undefined);
const mockLogout = vi.fn().mockResolvedValue(undefined);
const mockGetAccessTokenSilently = vi.fn().mockResolvedValue("mock.rs256.access-token");

let mockAuth0State = {
  isAuthenticated: false,
  isLoading: false,
  user: undefined as
    | { sub: string; name: string; email: string; email_verified: boolean; picture?: string }
    | undefined,
  error: undefined as Error | undefined,
};

let capturedOnRedirectCallback: ((appState?: { returnTo?: string }) => void) | undefined;

vi.mock("@auth0/auth0-react", () => ({
  Auth0Provider: ({
    children,
    onRedirectCallback,
  }: {
    children: React.ReactNode;
    onRedirectCallback?: (appState?: { returnTo?: string }) => void;
  }) => {
    capturedOnRedirectCallback = onRedirectCallback;
    return <>{children}</>;
  },
  useAuth0: () => ({
    ...mockAuth0State,
    loginWithRedirect: mockLoginWithRedirect,
    logout: mockLogout,
    getAccessTokenSilently: mockGetAccessTokenSilently,
  }),
}));

describe("Auth0 Google Authentication & Layout Separation", () => {
  const originalAdapter = apiClient.defaults.adapter;

  beforeEach(() => {
    mockLoginWithRedirect.mockClear();
    mockLogout.mockClear();
    mockGetAccessTokenSilently.mockClear();
    mockAuth0State = {
      isAuthenticated: false,
      isLoading: false,
      user: undefined,
      error: undefined,
    };
    capturedOnRedirectCallback = undefined;
    localStorage.clear();
    useProgressStore.setState({
      activeUserSub: null,
      lastVisitedTopic: null,
      completedStages: {},
      topicDetails: {},
      recentActivity: [],
      savedTopics: [],
      guestSnapshot: {
        lastVisitedTopic: null,
        completedStages: {},
        topicDetails: {},
        recentActivity: [],
        savedTopics: [],
      },
    });
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it("forces google-oauth2 connection, redirects to /dashboard by default, and guards open redirects", () => {
    const opts = buildGoogleLoginOptions("/learn/graphs", {
      domain: "example.us.auth0.com",
      clientId: "client-id-test",
      audience: "https://api.structurax.app",
      redirectUri: "http://localhost:5174",
    });
    expect(opts.authorizationParams.connection).toBe("google-oauth2");
    expect(opts.authorizationParams.audience).toBe("https://api.structurax.app");
    expect(opts.appState.returnTo).toBe("/learn/graphs");

    const defaultOpts = buildGoogleLoginOptions(undefined, {
      domain: "example.us.auth0.com",
      clientId: "client-id-test",
      audience: "https://api.structurax.app",
      redirectUri: "http://localhost:5174",
    });
    expect(defaultOpts.appState.returnTo).toBe("/dashboard");

    const openRedirectGuard = buildGoogleLoginOptions("//evil.example.com", {
      domain: "example.us.auth0.com",
      clientId: "client-id-test",
      audience: "https://api.structurax.app",
      redirectUri: "http://localhost:5174",
    });
    expect(openRedirectGuard.appState.returnTo).toBe("/dashboard");
  });

  it("displays public home on / without sidebar and triggers Google Universal Login redirecting to /dashboard", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Auth0ProviderWithNavigate>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
            </Route>
          </Routes>
        </Auth0ProviderWithNavigate>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: /Learn Data Structures & Algorithms Visually/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText("DSA Topics")).not.toBeInTheDocument();

    const loginButtons = screen.getAllByRole("button", { name: /Login with Google/i });
    fireEvent.click(loginButtons[0]);

    await waitFor(() => {
      expect(mockLoginWithRedirect).toHaveBeenCalledTimes(1);
    });
    expect(mockLoginWithRedirect.mock.calls[0][0].authorizationParams.connection).toBe(
      "google-oauth2",
    );
    expect(mockLoginWithRedirect.mock.calls[0][0].appState.returnTo).toBe("/dashboard");
  });

  it("shows Dashboard link and Logout on / when already authenticated without rendering dashboard sidebar", async () => {
    mockAuth0State = {
      isAuthenticated: true,
      isLoading: false,
      user: {
        sub: "google-oauth2|home-auth",
        name: "Signed In User",
        email: "user@gmail.com",
        email_verified: true,
      },
      error: undefined,
    };

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Auth0ProviderWithNavigate>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
            </Route>
          </Routes>
        </Auth0ProviderWithNavigate>
      </MemoryRouter>,
    );

    expect(await screen.findByRole("link", { name: /^Dashboard$/i })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.getByRole("link", { name: /Open Dashboard/i })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.queryByText("DSA Topics")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Logout/i }));
    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
    });
  });

  it("enforces Auth0 Google login when unauthenticated users visit /dashboard and preserves returnTo", async () => {
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Auth0ProviderWithNavigate>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
              </Route>
            </Route>
          </Routes>
        </Auth0ProviderWithNavigate>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Redirecting to Google Sign-In/i)).toBeInTheDocument();
    expect(screen.queryByText("Recommended Learning Path")).not.toBeInTheDocument();

    await waitFor(() => {
      expect(mockLoginWithRedirect).toHaveBeenCalledTimes(1);
    });
    expect(mockLoginWithRedirect.mock.calls[0][0].authorizationParams.connection).toBe(
      "google-oauth2",
    );
    expect(mockLoginWithRedirect.mock.calls[0][0].appState.returnTo).toBe("/dashboard");
  });

  it("shows loading indicator while auth state initializes without rendering protected content", async () => {
    mockAuth0State = { ...mockAuth0State, isLoading: true };

    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Auth0ProviderWithNavigate>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Protected Student Secret</div>} />
            </Route>
          </Routes>
        </Auth0ProviderWithNavigate>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("status", { name: /Verifying authentication session/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Protected Student Secret")).not.toBeInTheDocument();
  });

  it("restores callback returnTo, injects Bearer token, isolates per-student DB progress, and clears state on logout", async () => {
    useProgressStore.getState().recordStageComplete("stacks", "Stacks", "concept", "Learn Concept");
    expect(useProgressStore.getState().completedStages["stacks"]).toEqual(["concept"]);

    const observedAuthHeaders: string[] = [];
    apiClient.defaults.adapter = async (config) => {
      const authHeader =
        typeof config.headers?.Authorization === "string"
          ? config.headers.Authorization
          : "";
      if (authHeader) observedAuthHeaders.push(authHeader);

      if (config.url?.includes("/auth/me")) {
        return {
          data: {
            id: 42,
            auth0_sub: "google-oauth2|987654321",
            email: "learner@gmail.com",
            email_verified: true,
            name: "Learner Google",
            picture: "https://lh3.googleusercontent.com/a/avatar",
            last_login_at: "2026-12-03T10:00:00Z",
            created_at: "2026-12-03T09:00:00Z",
            updated_at: "2026-12-03T10:00:00Z",
          },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }
      if (config.url?.includes("/progress/executions")) {
        return {
          data: [
            {
              id: 7,
              topic_id: "trees",
              operation: "BST_INSERT",
              input_state: {},
              output_state: {},
              event_count: 5,
              is_valid: true,
              created_at: "2026-12-03T10:05:00Z",
            },
          ],
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }
      if (config.url?.includes("/progress")) {
        return {
          data: {
            student_id: 42,
            last_visited_topic: null,
            recent_activity: [],
            saved_topics: ["trees"],
            topics: {},
          },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }
      return {
        data: { status: "ok" },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    mockAuth0State = {
      isAuthenticated: true,
      isLoading: false,
      user: {
        sub: "google-oauth2|987654321",
        name: "Learner Google",
        email: "learner@gmail.com",
        email_verified: true,
      },
      error: undefined,
    };

    function CallbackTester() {
      const { isAuthenticated } = useAuthSession();
      return (
        <div>
          <span>Auth:{String(isAuthenticated)}</span>
          <button
            type="button"
            onClick={() => capturedOnRedirectCallback?.({ returnTo: "/profile" })}
          >
            Trigger Callback
          </button>
        </div>
      );
    }

    render(
      <MemoryRouter initialEntries={["/callback"]}>
        <Auth0ProviderWithNavigate>
          <Routes>
            <Route path="/callback" element={<CallbackTester />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path="/profile" element={<ProfilePage />} />
              </Route>
            </Route>
          </Routes>
        </Auth0ProviderWithNavigate>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(observedAuthHeaders).toContain("Bearer mock.rs256.access-token");
    });

    await waitFor(() => {
      expect(useProgressStore.getState().activeUserSub).toBe("google-oauth2|987654321");
      expect(useProgressStore.getState().completedStages).toEqual({});
      expect(useProgressStore.getState().savedTopics).toEqual(["trees"]);
    });

    fireEvent.click(screen.getByRole("button", { name: "Trigger Callback" }));

    expect(await screen.findByRole("heading", { name: "Student Profile" })).toBeInTheDocument();
    expect(await screen.findByText("BST_INSERT")).toBeInTheDocument();
    expect(screen.getAllByText("Learner Google").length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole("button", { name: "Sign out" })[0]);
    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
    });
    expect(useProgressStore.getState().activeUserSub).toBeNull();
  });

  it("handles 401 unauthorized API responses with non-blocking session alert and no redirect loop", async () => {
    mockAuth0State = {
      isAuthenticated: true,
      isLoading: false,
      user: {
        sub: "google-oauth2|expired-user",
        name: "Expired Session User",
        email: "expired@gmail.com",
        email_verified: true,
      },
      error: undefined,
    };

    apiClient.defaults.adapter = async (config) => {
      const error = Object.assign(new Error("Unauthorized"), {
        isAxiosError: true,
        response: {
          status: 401,
          data: { detail: "Access token has expired" },
        },
        config,
      });
      throw error;
    };

    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Auth0ProviderWithNavigate>
          <DashboardLayout>
            <div>Dashboard Content Still Visible</div>
            <AppHeader />
          </DashboardLayout>
        </Auth0ProviderWithNavigate>
      </MemoryRouter>,
    );

    await expect(fetchCurrentStudent()).rejects.toThrow();

    expect(
      await screen.findByText(
        /Your session could not be verified\. Please sign in again with Google\./i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Dashboard Content Still Visible")).toBeInTheDocument();
  });
});
