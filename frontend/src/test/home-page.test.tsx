import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthSessionContext } from "../auth/Auth0ProviderWithNavigate";
import { PublicLayout } from "../components/layout/PublicLayout";
import HomePage from "../pages/HomePage";

function renderHome(isAuthenticated = false) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <AuthSessionContext.Provider
        value={{
          isConfigured: true,
          isAuthenticated,
          isLoading: false,
          user: isAuthenticated
            ? { sub: "google-oauth2|test", name: "Test Student", email: "test@gmail.com" }
            : undefined,
          studentProfile: null,
          error: null,
          authErrorNotice: null,
          loginWithGoogle: async () => undefined,
          logout: async () => undefined,
          getAccessToken: async () => null,
          clearAuthError: () => undefined,
        }}
      >
        <PublicLayout>
          <HomePage />
        </PublicLayout>
      </AuthSessionContext.Provider>
    </MemoryRouter>,
  );
}

describe("Premium Home Page — Interactive DSA Universe", () => {
  it("renders navbar, interactive DSA hero, all 8 features, all 12 topic cards, 8-stage timeline, product preview, about, CTA, and footer", () => {
    renderHome(false);

    // Navbar & branding
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open menu" })).toBeInTheDocument();

    // Hero
    expect(
      screen.getByRole("heading", { name: /Understand Data Structures\./i }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("interactive-dsa-universe")).toBeInTheDocument();

    // 8 Features
    expect(screen.getByRole("heading", { name: "Learn Concepts Visually" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Watch Step-by-Step Animations" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Try It Yourself" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Predict the Next Step" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Debugging Challenges" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Contextual AI Tutor" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Topic-Wise Quizzes" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Track Your Progress" })).toBeInTheDocument();

    // All 12 topics & routes
    expect(screen.getByRole("link", { name: /Static & Dynamic Memory Allocation/i })).toHaveAttribute(
      "href",
      "/learn/static-dynamic-memory",
    );
    expect(screen.getByRole("link", { name: /Singly Linked Lists/i })).toHaveAttribute(
      "href",
      "/learn/singly-linked-list",
    );
    expect(screen.getByRole("link", { name: /Doubly Linked Lists/i })).toHaveAttribute(
      "href",
      "/learn/doubly-linked-list",
    );
    expect(screen.getByRole("link", { name: /Circular Linked Lists/i })).toHaveAttribute(
      "href",
      "/learn/circular-linked-list",
    );
    expect(screen.getByRole("link", { name: /Polynomial Applications/i })).toHaveAttribute(
      "href",
      "/learn/polynomial-applications",
    );
    expect(screen.getByRole("link", { name: /Stacks/i })).toHaveAttribute("href", "/learn/stacks");
    expect(screen.getByRole("link", { name: /Queues/i })).toHaveAttribute("href", "/learn/queues");
    expect(screen.getByRole("link", { name: /Binary Search Trees/i })).toHaveAttribute(
      "href",
      "/learn/trees",
    );
    expect(screen.getByRole("link", { name: /Trees & Priority Heaps/i })).toHaveAttribute(
      "href",
      "/learn/heaps",
    );
    expect(screen.getByRole("link", { name: /Advanced Trees/i })).toHaveAttribute(
      "href",
      "/learn/advanced-trees",
    );
    expect(screen.getByRole("link", { name: /Graphs/i })).toHaveAttribute("href", "/learn/graphs");
    expect(screen.getByRole("link", { name: /Hashing/i })).toHaveAttribute("href", "/learn/hashing");
    expect(screen.getByRole("link", { name: /Explore All Topics/i })).toHaveAttribute(
      "href",
      "/curriculum",
    );

    // 8-stage timeline & product preview & about & CTA & footer
    expect(
      screen.getByRole("heading", { name: /One Guided Eight-Stage Learning Journey/i }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("algorithm-panel")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Learn the Logic Behind Every Operation\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Stop Memorizing\. Start Understanding\./i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/© 2026 StructuraX/i)).toBeInTheDocument();
  });

  it("supports interactive hero mode switching, node inspection, pause toggle, stage timeline selection, and AlgorithmPanel preview stepping", () => {
    renderHome(false);

    // Hero InteractiveDSAUniverse mode tabs & node inspection
    fireEvent.click(screen.getByRole("tab", { name: "Binary Tree" }));
    expect(screen.getByRole("img", { name: /Interactive Binary Tree visualization/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tree node 55" }));
    expect(screen.getByText(/Tree Node \(55\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Graph BFS" }));
    expect(screen.getByRole("img", { name: /Interactive Graph BFS visualization/i })).toBeInTheDocument();

    // Pause/Play button
    const pauseOrPlay = screen.getByRole("button", { name: /Pause|Play/i });
    const initialLabel = pauseOrPlay.textContent;
    fireEvent.click(pauseOrPlay);
    expect(screen.getByRole("button", { name: /Pause|Play/i }).textContent).not.toBe(initialLabel);

    // 8-stage learning journey selection
    fireEvent.click(screen.getByRole("tab", { name: /05.*Debugging Lab/i }));
    expect(screen.getByText(/Diagnose intentionally broken structures/i)).toBeInTheDocument();

    // Product experience preview playback
    expect(screen.getByText("Preview Step 3 of 4")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(screen.getByText("Preview Step 4 of 4")).toBeInTheDocument();

    // Mobile drawer toggle
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("navigation", { name: "Mobile" })).toBeInTheDocument();
  });

  it("replaces Login / Get Started with Continue Learning and Logout when authenticated", () => {
    renderHome(true);

    const continueLinks = screen.getAllByRole("link", { name: /Continue Learning/i });
    expect(continueLinks.length).toBeGreaterThanOrEqual(2);
    expect(continueLinks[0]).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("button", { name: /^Logout$/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Login$/i })).not.toBeInTheDocument();
  });
});
