/**
 * ============================================================================
 *  main.tsx — where the React app boots up.
 * ============================================================================
 *
 *  We wrap our whole app in two "providers":
 *
 *  1) QueryClientProvider (React Query) — a smart data manager. It fetches
 *     data from the backend, remembers (caches) it, and automatically re-fetches
 *     when something changes. No more manual loading spinners everywhere.
 *
 *  2) BrowserRouter (React Router) — lets the app have multiple pages with
 *     real URLs (like /dashboard and /profile) without reloading the browser.
 *
 *  Think of these as "context" that every component inside can tap into.
 * ============================================================================
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";

// Create the React Query "client" — the brain that manages all our data.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't spam the server: consider data "fresh" for 10 seconds.
      staleTime: 10_000,
      retry: 1, // if a request fails, try once more before giving up.
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>
);
