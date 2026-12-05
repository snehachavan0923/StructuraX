import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  AuthSessionContext,
  type AuthSessionValue,
} from "../auth/Auth0ProviderWithNavigate";
import { LandingNavbar } from "../components/home/LandingNavbar";
import { AppHeader } from "../components/layout/AppHeader";
import { AppSidebar } from "../components/layout/AppSidebar";
import * as api from "../lib/api";

const authenticatedSession: AuthSessionValue = {
  isConfigured: true,
  isAuthenticated: true,
  isLoading: false,
  user: { sub: "google-oauth2|test", name: "Test Student", email: "test@example.com" },
  studentProfile: null,
  error: null,
  authErrorNotice: null,
  loginWithGoogle: async () => undefined,
  logout: async () => undefined,
  getAccessToken: async () => null,
  clearAuthError: () => undefined,
};

describe("Dashboard brand consistency", () => {
  beforeEach(() => {
    vi.spyOn(api, "fetchHealth").mockResolvedValue({
      status: "ok",
      api: "ok",
      database: { status: "healthy" },
      engine: { status: "healthy" },
      checked_at: "2026-12-05T00:00:00Z",
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the Home Page logo symbol and wordmark styling in the dashboard header and sidebar", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <AuthSessionContext.Provider value={authenticatedSession}>
          <LandingNavbar />
          <AppHeader />
          <AppSidebar />
        </AuthSessionContext.Provider>
      </MemoryRouter>,
    );

    const logos = Array.from(container.querySelectorAll('svg[viewBox="0 0 64 64"]'));
    expect(logos).toHaveLength(3);

    const symbolPaths = logos.map((logo) =>
      Array.from(logo.querySelectorAll("path"), (path) => path.getAttribute("d")),
    );
    expect(symbolPaths[1]).toEqual(symbolPaths[0]);
    expect(symbolPaths[2]).toEqual(symbolPaths[0]);

    for (const logo of logos) {
      const wordmark = logo.parentElement?.querySelector(".font-display");
      expect(wordmark).toHaveClass("font-bold", "tracking-tight", "text-base");
    }

    expect(container.textContent).not.toContain("SX");
  });
});
