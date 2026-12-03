import { expect, test } from "@playwright/test";

test.describe("Auth0 Google-Only Authentication Flow", () => {
  test("1. Unauthenticated /profile redirects to Google-only /login without password fields", async ({
    page,
  }) => {
    await page.goto("/profile");

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText("Sign in to StructuraX")).toBeVisible();
    await expect(page.getByRole("button", { name: /Continue with Google/i })).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.locator('input[type="email"]')).toHaveCount(0);
  });

  test("2. Clicking Continue with Google initiates Auth0 PKCE redirect with google-oauth2 connection", async ({
    page,
  }) => {
    let capturedAuthorizeUrl: URL | null = null;

    await page.route("https://**.auth0.com/authorize**", async (route) => {
      capturedAuthorizeUrl = new URL(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<html><body><h1>Intercepted Auth0 Authorize</h1></body></html>",
      });
    });

    await page.goto("/login");
    await page.getByRole("button", { name: /Continue with Google/i }).click();

    await expect.poll(() => capturedAuthorizeUrl !== null).toBe(true);
    expect(capturedAuthorizeUrl!.pathname).toBe("/authorize");
    expect(capturedAuthorizeUrl!.searchParams.get("connection")).toBe("google-oauth2");
    expect(capturedAuthorizeUrl!.searchParams.get("response_type")).toBe("code");
    expect(capturedAuthorizeUrl!.searchParams.get("code_challenge_method")).toBe("S256");
    expect(capturedAuthorizeUrl!.searchParams.get("audience")).toBe("https://api.structurax.app");
  });

  test("3. Backend protected endpoints reject unauthenticated requests with 401", async ({
    request,
  }) => {
    const meResp = await request.get("http://127.0.0.1:8011/api/v1/auth/me");
    expect(meResp.status()).toBe(401);

    const progressResp = await request.get("http://127.0.0.1:8011/api/v1/progress");
    expect(progressResp.status()).toBe(401);

    const execLogsResp = await request.get("http://127.0.0.1:8011/api/v1/progress/executions");
    expect(execLogsResp.status()).toBe(401);
  });
});
