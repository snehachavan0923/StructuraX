# StructuraX — Public Home & Authenticated Student Dashboard Separation Report

**Status:** Implemented and verified across routing, layouts, Auth0 Google login/logout redirects, per-student session isolation, Vitest/RTL, FastAPI/pytest, Vite production build, and Playwright E2E regression tests.

---

## 1. Routes Changed

Configured in [routes/index.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/routes/index.tsx):

| Route | Layout | Auth Enforcement | Behavior |
|---|---|---|---|
| `/` | `PublicLayout` | Public (no login required) | Always renders the simple Midnight Graphite public home page. Displays **Login with Google** when logged out, or **Dashboard** + **Logout** + **Open Dashboard** when authenticated. Never displays the dashboard sidebar or personal learning data. |
| `/login` | `PublicLayout` | Public | Standalone Google-only Auth0 login card. Redirects authenticated users to `returnTo` or `/dashboard`. |
| `/dashboard` | `DashboardLayout` | `ProtectedRoute` | Moves the authenticated Student Dashboard (sidebar, C-Engine status badge, progress overview, recommended topics) behind Auth0 Google authentication. |
| `/curriculum` | `DashboardLayout` | `ProtectedRoute` | Protected curriculum discovery map inside the authenticated dashboard shell. |
| `/learn/:topicId` | `DashboardLayout` | `ProtectedRoute` | Protected 8-stage DSA learning studios across Topics 1–12 inside the authenticated dashboard shell. |
| `/profile` | `DashboardLayout` | `ProtectedRoute` | Protected student profile & authenticated C11 execution history view. |
| `*` | `PublicLayout` | Public | Not-found fallback inside the public layout. |

Auth0 redirect callback handling (`onRedirectCallback` in `Auth0ProviderWithNavigate`) remains active globally above `AppRoutes`, restoring `appState.returnTo` (defaulting to `/dashboard`) upon callback completion.

---

## 2. Layout Changes

- **Added [PublicLayout.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/layout/PublicLayout.tsx):**
  - Renders a clean Midnight Graphite top navigation bar with StructuraX branding (`SX StructuraX`), color theme switcher (`ThemeToggle`), and auth-aware navigation controls (`Login with Google` when unauthenticated; `Dashboard` link + `Logout` button when authenticated).
  - Contains no dashboard sidebar (`AppSidebar` / `MobileNav`), no topic tree, and no student-specific stats.
- **Refactored [DashboardLayout.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/layout/DashboardLayout.tsx) & [AppShell.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/layout/AppShell.tsx):**
  - Extracted the existing authenticated shell (`AppSidebar`, `MobileNav`, `AppHeader`, non-blocking session alert banner, full-bleed `/learn/*` support) into `DashboardLayout`.
  - Kept `AppShell.tsx` as a thin compatibility re-export of `DashboardLayout` without duplicating shell markup.
- **Simplified [HomePage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/pages/HomePage.tsx):**
  - Replaced the previous interactive dashboard-embedded landing content with a clean, temporary Midnight Graphite welcome card containing StructuraX branding and **Login with Google** (unauthenticated) or **Open Dashboard** (authenticated), with zero student progress metrics.

---

## 3. Authentication & Redirect Behavior

- **Unauthenticated visits to `/`:** Renders `PublicLayout` + `HomePage` cleanly without redirecting or rendering the dashboard sidebar.
- **Clicking Login with Google on `/`:** Triggers Auth0 Universal Login with `connection: "google-oauth2"`, PKCE (`S256`), configured API audience, and `appState.returnTo: "/dashboard"`.
- **Unauthenticated visits to `/dashboard`, `/curriculum`, `/learn/*`, or `/profile`:** [ProtectedRoute.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/auth/ProtectedRoute.tsx) blocks protected content, preserves the intended route (`pathname + search + hash`), invokes `loginWithGoogle(returnTo)` automatically to redirect to Auth0 Google Universal Login, and displays a Midnight Graphite fallback card (`Login with Google` / `Return to Public Home`).
- **Browser refresh preservation:** [Auth0ProviderWithNavigate.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/auth/Auth0ProviderWithNavigate.tsx) configures `cacheLocation="localstorage"` with `useRefreshTokens={true}` so refreshing `/dashboard` or `/learn/*` preserves the authenticated session without custom manual `localStorage` token management.
- **Same-origin loopback dev/test consistency:** [auth-config.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/src/auth/auth-config.ts) keeps `redirectUri` on `127.0.0.1` when accessed via `127.0.0.1` so PKCE transaction state survives callback redirects identically on both `localhost` and `127.0.0.1`.
- **Logout & multi-account isolation:** Logging out clears Auth0 session state and resets the authenticated progress store (`clearAuthenticatedSession()`), returning the user to `/`. Signing in with another Google account fetches only that account's PostgreSQL `/api/v1/auth/me` and `/api/v1/progress` snapshot keyed by verified Auth0 `sub`.

---

## 4. Files Modified / Added

### Frontend Application
- [frontend/src/auth/auth-config.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/src/auth/auth-config.ts)
- [frontend/src/auth/Auth0ProviderWithNavigate.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/auth/Auth0ProviderWithNavigate.tsx)
- [frontend/src/auth/ProtectedRoute.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/auth/ProtectedRoute.tsx)
- [frontend/src/components/layout/PublicLayout.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/layout/PublicLayout.tsx)
- [frontend/src/components/layout/DashboardLayout.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/layout/DashboardLayout.tsx)
- [frontend/src/components/layout/AppShell.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/layout/AppShell.tsx)
- [frontend/src/pages/HomePage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/pages/HomePage.tsx)
- [frontend/src/routes/index.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/routes/index.tsx)

### Tests
- [frontend/src/App.test.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/App.test.tsx)
- [frontend/src/test/auth.test.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/test/auth.test.tsx)
- [frontend/e2e/helpers/auth-mock.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/e2e/helpers/auth-mock.ts)
- [frontend/e2e/auth.spec.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/e2e/auth.spec.ts)
- [frontend/e2e/phase1-redesign.spec.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/e2e/phase1-redesign.spec.ts)
- Updated protected route navigation in all 12 topic/panel E2E specs (`memory-allocation.spec.ts`, `singly-linked-list.spec.ts`, `doubly-linked-list.spec.ts`, `circular-linked-list.spec.ts`, `polynomial-applications.spec.ts`, `stacks.spec.ts`, `queues.spec.ts`, `trees.spec.ts`, `heaps.spec.ts`, `advanced-trees.spec.ts`, `graphs.spec.ts`, `hashing.spec.ts`, `algorithm-panel-unified.spec.ts`) to authenticate via the Auth0 OAuth PKCE protocol mock before visiting `/learn/*`.

---

## 5. Verification Results

Executed after the final code changes:

- **Frontend TypeScript (`npx tsc --noEmit`):** Passed with 0 errors.
- **Frontend Unit/Integration (`npm test -- --run`):** Passed (`17` test files, `68/68` tests passed, including public home separation, `ProtectedRoute` redirect + `returnTo` preservation, Google login options, Bearer token injection, `401` handling, and guest/student store isolation).
- **Frontend Production Build (`npm run build`):** Passed cleanly (`tsc -b && vite build`).
- **Backend Verification (`.venv/bin/pytest -v`, `ruff check`, `mypy app`):** Passed (`24/24` pytest tests passed, Ruff clean, MyPy clean across `41` files).
- **End-to-End Playwright (`npx playwright test --workers=2`):** Passed (`38/38` tests passed across `auth.spec.ts`, `phase1-redesign.spec.ts`, `algorithm-panel-unified.spec.ts`, and Topics 1–12). Note: Playwright intercepts external `*.auth0.com` `/authorize`, `/oauth/token`, and `/v2/logout` requests plus `/api/v1/auth/**` and `/api/v1/progress/**` via `page.route` to simulate multi-account Google OAuth PKCE callbacks without interactive Google credentials, while `/api/v1/execution/**` and unauthenticated `401` checks hit the live FastAPI + native C11 engine directly.

---

## 6. Notes / Remaining Items

- Ensure `http://localhost:5174` is configured in Auth0 **Allowed Callback URLs**, **Allowed Logout URLs**, and **Allowed Web Origins** (and `http://127.0.0.1:5174` if accessing locally via `127.0.0.1`).
- Interactive browser sign-in against live `accounts.google.com` requires manual human credentials and was validated at the Auth0 PKCE protocol boundary in automated E2E tests.
