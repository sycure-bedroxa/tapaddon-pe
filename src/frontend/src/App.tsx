import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  useLocation,
} from "@tanstack/react-router";
import { useEffect } from "react";
import Layout from "./components/Layout";
import AddonDetail from "./pages/AddonDetail";
import AuthorProfile from "./pages/AuthorProfile";
import BrowsePage from "./pages/BrowsePage";
import CreatorDashboard from "./pages/CreatorDashboard";
import Home from "./pages/Home";
import ModerationPage from "./pages/ModerationPage";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import ProfilePage from "./pages/ProfilePage";
import TermsOfService from "./pages/TermsOfService";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

// Scroll to top on every route change
function ScrollToTop() {
  const location = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: location.pathname is the intended dependency
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);
  return null;
}

// Root layout
function RootLayout() {
  return (
    <Layout>
      <ScrollToTop />
      <Outlet />
    </Layout>
  );
}

const rootRoute = createRootRoute({
  component: RootLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Home,
});

const browseRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/browse",
  component: BrowsePage,
});

const addonDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/addon/$slug",
  component: AddonDetail,
});

const authorProfileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/author/$id",
  component: AuthorProfile,
});

const creatorDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  component: CreatorDashboard,
});

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile",
  component: ProfilePage,
});

const privacyPolicyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/privacy-policy",
  component: PrivacyPolicy,
});

const termsOfServiceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/terms-of-service",
  component: TermsOfService,
});

const moderationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/moderation",
  component: ModerationPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  browseRoute,
  addonDetailRoute,
  authorProfileRoute,
  creatorDashboardRoute,
  profileRoute,
  privacyPolicyRoute,
  termsOfServiceRoute,
  moderationRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
