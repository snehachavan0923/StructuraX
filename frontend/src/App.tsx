import * as React from "react";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Auth0ProviderWithNavigate } from "./auth/Auth0ProviderWithNavigate";
import { AppRoutes } from "./routes";
import { useThemeStore } from "./stores/theme-store";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  // Ensure the theme attribute is set on mount
  React.useEffect(() => {
    const resolved = useThemeStore.getState().resolvedTheme;
    document.documentElement.setAttribute("data-theme", resolved);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Auth0ProviderWithNavigate>
          <AppRoutes />
        </Auth0ProviderWithNavigate>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
