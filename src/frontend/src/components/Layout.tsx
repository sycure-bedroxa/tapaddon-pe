import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Compass,
  Home,
  LogIn,
  LogOut,
  Menu,
  Search,
  Shield,
  Upload,
  User,
  X,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useGetCallerUserProfile, useIsCallerAdmin } from "../hooks/useQueries";

interface LayoutProps {
  children: React.ReactNode;
}

/** Minecraft-style isometric cube rendered as inline SVG — no image files. */
function MinecraftCubeIcon({ size = 36 }: { size?: number }) {
  // Isometric cube: top face, left face, right face
  // Using green palette to match the site theme
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Top face */}
      <polygon points="18,3 33,11 18,19 3,11" fill="#4ADE80" />
      {/* Left face */}
      <polygon points="3,11 18,19 18,33 3,25" fill="#16A34A" />
      {/* Right face */}
      <polygon points="18,19 33,11 33,25 18,33" fill="#22C55E" />
      {/* Pixel detail on top face — small darker square for Minecraft texture feel */}
      <rect
        x="14"
        y="8"
        width="4"
        height="4"
        fill="#86EFAC"
        opacity="0.5"
        transform="skewX(-30) skewY(15)"
      />
    </svg>
  );
}

function Header() {
  const { login, clear, loginStatus, identity } = useInternetIdentity();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: isAdmin } = useIsCallerAdmin();
  const { data: userProfile } = useGetCallerUserProfile();
  const isAuthenticated = !!identity;
  const isLoggingIn = loginStatus === "logging-in";

  const handleAuth = async () => {
    if (isAuthenticated) {
      await clear();
      queryClient.clear();
    } else {
      try {
        await login();
      } catch (error: unknown) {
        const err = error as Error;
        if (err.message === "User is already authenticated") {
          await clear();
          setTimeout(() => login(), 300);
        }
      }
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchValue.trim()) {
      navigate({
        to: "/browse",
        search: { q: searchValue.trim() } as Record<string, string>,
      });
    }
  };

  const profilePictureUrl = userProfile?.profilePicture
    ? userProfile.profilePicture.getDirectURL()
    : null;

  return (
    <header
      className="sticky top-0 z-50 w-full"
      style={{
        height: "var(--header-h)",
        backgroundColor: "#0F172A",
        borderBottom: "1px solid #1F2937",
        boxShadow: "0 2px 16px rgba(0,0,0,0.4)",
      }}
    >
      <div className="max-w-7xl mx-auto h-full flex items-center gap-4 px-4 lg:px-6">
        {/* Logo */}
        <Link
          to="/"
          className="logo-link shrink-0 flex items-center gap-2 group"
          aria-label="TapAddon PE - Home"
        >
          <div className="logo-wrapper transition-transform duration-200 group-hover:scale-110 group-hover:drop-shadow-[0_0_8px_rgba(34,197,94,0.7)]">
            <MinecraftCubeIcon size={34} />
          </div>
          <span
            className="text-base font-bold tracking-tight transition-colors duration-200 group-hover:text-green-400"
            style={{ color: "#E5E7EB" }}
          >
            TapAddon
          </span>
        </Link>

        {/* Search bar - centered */}
        <form
          onSubmit={handleSearch}
          className="flex-1 max-w-xl mx-auto hidden md:flex"
        >
          <div className="relative w-full">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2"
              size={18}
              style={{ color: "#9CA3AF" }}
            />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search addons, maps, shaders..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm font-medium transition-all"
              style={{
                backgroundColor: "#111827",
                border: "1px solid #1F2937",
                color: "#E5E7EB",
              }}
              aria-label="Search addons"
            />
          </div>
        </form>

        {/* Right actions */}
        <div className="flex items-center gap-2 ml-auto md:ml-0">
          {/* Moderation link (admin only) */}
          {isAdmin && (
            <Link
              to="/moderation"
              className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
              style={{
                color: "#22C55E",
                backgroundColor: "rgba(34,197,94,0.1)",
              }}
              data-ocid="nav.moderation.link"
            >
              <Shield size={16} />
              <span>Moderation</span>
            </Link>
          )}

          {/* Upload button */}
          {isAuthenticated && (
            <Link
              to="/dashboard"
              className="hidden md:flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
              style={{ backgroundColor: "#22C55E", color: "#0F172A" }}
            >
              <Upload size={16} />
              <span>Upload</span>
            </Link>
          )}

          {/* Profile link for authenticated users */}
          {isAuthenticated && (
            <Link
              to="/profile"
              className="hidden md:flex items-center justify-center w-9 h-9 rounded-full overflow-hidden transition-all"
              style={{ border: "2px solid #374151" }}
              aria-label="My Profile"
              title={userProfile?.username || "My Profile"}
            >
              {profilePictureUrl ? (
                <img
                  src={profilePictureUrl}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{ backgroundColor: "#1F2937" }}
                >
                  <User size={16} style={{ color: "#9CA3AF" }} />
                </div>
              )}
            </Link>
          )}

          {/* Login/Logout */}
          <button
            type="button"
            onClick={handleAuth}
            disabled={isLoggingIn}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all disabled:opacity-50"
            style={
              isAuthenticated
                ? { backgroundColor: "#1F2937", color: "#E5E7EB" }
                : { backgroundColor: "#22C55E", color: "#0F172A" }
            }
            aria-label={isAuthenticated ? "Logout" : "Login"}
          >
            {isLoggingIn ? (
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span className="hidden sm:inline">Logging in...</span>
              </span>
            ) : isAuthenticated ? (
              <>
                <LogOut size={16} />
                <span className="hidden sm:inline">Logout</span>
              </>
            ) : (
              <>
                <LogIn size={16} />
                <span className="hidden sm:inline">Login</span>
              </>
            )}
          </button>

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="md:hidden p-2 rounded-lg"
            style={{ color: "#9CA3AF" }}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile search dropdown */}
      {mobileMenuOpen && (
        <div
          className="md:hidden px-4 pb-3 pt-2"
          style={{
            backgroundColor: "#0F172A",
            borderBottom: "1px solid #1F2937",
          }}
        >
          <form onSubmit={handleSearch}>
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2"
                size={18}
                style={{ color: "#9CA3AF" }}
              />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search addons..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm"
                style={{
                  backgroundColor: "#111827",
                  border: "1px solid #1F2937",
                  color: "#E5E7EB",
                }}
                aria-label="Search addons mobile"
              />
            </div>
          </form>
          {isAuthenticated && (
            <div className="mt-2 flex gap-2">
              <Link
                to="/dashboard"
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-semibold"
                style={{ backgroundColor: "#22C55E", color: "#0F172A" }}
                onClick={() => setMobileMenuOpen(false)}
              >
                <Upload size={16} />
                Upload
              </Link>
              <Link
                to="/profile"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium"
                style={{ color: "#E5E7EB", backgroundColor: "#1F2937" }}
                onClick={() => setMobileMenuOpen(false)}
              >
                <User size={16} />
                Profile
              </Link>
              {isAdmin && (
                <Link
                  to="/moderation"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium"
                  style={{
                    color: "#22C55E",
                    backgroundColor: "rgba(34,197,94,0.1)",
                  }}
                  onClick={() => setMobileMenuOpen(false)}
                  data-ocid="nav.moderation.link"
                >
                  <Shield size={16} />
                  Moderation
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}

function MobileBottomNav() {
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;
  const { identity } = useInternetIdentity();
  const { data: isAdmin } = useIsCallerAdmin();
  const navigate = useNavigate();

  type NavPath = "/" | "/browse" | "/dashboard" | "/profile" | "/moderation";

  const baseItems: {
    icon: React.ComponentType<{ size?: number }>;
    label: string;
    path: NavPath;
  }[] = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Compass, label: "Browse", path: "/browse" },
    { icon: Upload, label: "Upload", path: "/dashboard" },
    {
      icon: User,
      label: "Profile",
      path: (identity ? "/profile" : "/dashboard") as NavPath,
    },
  ];

  const adminItem: {
    icon: React.ComponentType<{ size?: number }>;
    label: string;
    path: NavPath;
  } = {
    icon: Shield,
    label: "Mod",
    path: "/moderation",
  };

  const items = isAdmin ? [...baseItems, adminItem] : baseItems;

  return (
    <nav className="bottom-nav md:hidden" aria-label="Mobile navigation">
      {items.map(({ icon: Icon, label, path }) => {
        const isActive = currentPath === path;
        return (
          <button
            type="button"
            key={label}
            className={`bottom-nav-item ${isActive ? "active" : ""}`}
            onClick={() => navigate({ to: path })}
            aria-label={label}
            data-ocid={`nav.${label.toLowerCase()}.button`}
          >
            <Icon size={22} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="mt-16 pb-20 md:pb-8"
      style={{ backgroundColor: "#0B1120", borderTop: "1px solid #1F2937" }}
    >
      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <MinecraftCubeIcon size={28} />
              <span
                className="text-sm font-semibold"
                style={{ color: "#E5E7EB" }}
              >
                TapAddon PE
              </span>
            </div>
            <p className="text-sm" style={{ color: "#9CA3AF" }}>
              The best place to discover and share Minecraft PE addons, maps,
              shaders, and more.
            </p>
          </div>

          {/* Browse */}
          <div>
            <h4
              className="text-sm font-semibold mb-3"
              style={{ color: "#E5E7EB" }}
            >
              Browse
            </h4>
            <ul className="space-y-2">
              {["Addons", "Maps", "Texture Packs", "Shaders", "Scripts"].map(
                (item) => (
                  <li key={item}>
                    <Link
                      to="/browse"
                      className="text-sm transition-colors hover:text-primary"
                      style={{ color: "#9CA3AF" }}
                    >
                      {item}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </div>

          {/* Community */}
          <div>
            <h4
              className="text-sm font-semibold mb-3"
              style={{ color: "#E5E7EB" }}
            >
              Community
            </h4>
            <ul className="space-y-2">
              {[
                { label: "Upload Content", to: "/dashboard" },
                { label: "Creator Dashboard", to: "/dashboard" },
              ].map(({ label, to }) => (
                <li key={label}>
                  <Link
                    to={to as "/dashboard"}
                    className="text-sm transition-colors hover:text-primary"
                    style={{ color: "#9CA3AF" }}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4
              className="text-sm font-semibold mb-3"
              style={{ color: "#E5E7EB" }}
            >
              Legal
            </h4>
            <ul className="space-y-2">
              <li>
                <a
                  href="mailto:dmca@tapaddon.pe"
                  className="text-sm transition-colors hover:text-primary"
                  style={{ color: "#9CA3AF" }}
                >
                  Report / DMCA
                </a>
              </li>
              <li>
                <Link
                  to="/privacy-policy"
                  className="text-sm transition-colors hover:text-primary"
                  style={{ color: "#9CA3AF" }}
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms-of-service"
                  className="text-sm transition-colors hover:text-primary"
                  style={{ color: "#9CA3AF" }}
                >
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div
          className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3"
          style={{ borderTop: "1px solid #1F2937" }}
        >
          <p className="text-xs" style={{ color: "#6B7280" }}>
            © {year} TapAddon PE. All rights reserved.
          </p>
          <p
            className="text-xs flex items-center gap-1"
            style={{ color: "#6B7280" }}
          >
            Made With <span style={{ color: "#22C55E" }}>♥️</span> By Bedroxa
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "#0F172A" }}
    >
      <Header />
      <main className="flex-1 pb-16 md:pb-0">{children}</main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
