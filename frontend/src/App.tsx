import * as React from "react";
import { BrowserRouter } from "react-router-dom";
import { Auth0ProviderWithNavigate } from "./auth/Auth0ProviderWithNavigate";
import { AppRoutes } from "./routes";
import { useThemeStore } from "./stores/theme-store";

export default function App() {
  // Ensure the theme attribute is set on mount
  React.useEffect(() => {
    const resolved = useThemeStore.getState().resolvedTheme;
    document.documentElement.setAttribute("data-theme", resolved);
  }, []);

  return (
    <BrowserRouter>
      <Auth0ProviderWithNavigate>
        <AppRoutes />
      </Auth0ProviderWithNavigate>
    </BrowserRouter>
  );
}
