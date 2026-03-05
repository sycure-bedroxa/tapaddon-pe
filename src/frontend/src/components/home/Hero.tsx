import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import { Layers, Map as MapIcon, Package, Search } from "lucide-react";
import { useState } from "react";
import { useHomeStats } from "../../hooks/useQueries";

interface HeroProps {
  onSearch?: (query: string) => void;
  isSearching?: boolean;
}

function StatValue({
  value,
  isLoading,
  isError,
}: { value: string; isLoading: boolean; isError: boolean }) {
  if (isLoading) {
    return (
      <Skeleton
        className="h-6 w-12 inline-block"
        style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
      />
    );
  }
  if (isError) {
    return (
      <span className="font-bold text-lg" style={{ color: "#E5E7EB" }}>
        —
      </span>
    );
  }
  return (
    <span className="font-bold text-lg" style={{ color: "#E5E7EB" }}>
      {value}
    </span>
  );
}

export default function Hero({ onSearch, isSearching }: HeroProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
  } = useHomeStats();

  const totalAddons = stats ? Number(stats.totalAddons) : 0;
  const totalDownloads = stats ? Number(stats.totalDownloads) : 0;
  const totalAuthors = stats ? Number(stats.totalUniqueAuthors) : 0;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      if (onSearch) {
        onSearch(searchQuery.trim());
      } else {
        navigate({ to: "/browse", search: { q: searchQuery.trim() } as any });
      }
    }
  };

  const statItems = [
    {
      icon: Package,
      label: "Addons",
      value: totalAddons.toLocaleString(),
    },
    {
      icon: Layers,
      label: "Downloads",
      value: totalDownloads.toLocaleString(),
    },
    {
      icon: MapIcon,
      label: "Creators",
      value: totalAuthors.toLocaleString(),
    },
  ];

  return (
    <section
      className="relative overflow-hidden"
      style={{ minHeight: "480px" }}
      aria-label="Hero section"
    >
      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url(/assets/generated/hero-bg.dim_1440x600.png)",
        }}
        aria-hidden="true"
      />
      {/* Gradient overlay */}
      <div className="absolute inset-0 animated-hero-bg" aria-hidden="true" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 py-20 text-center">
        {/* Badge */}
        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-6"
          style={{
            backgroundColor: "rgba(34,197,94,0.15)",
            color: "#22C55E",
            border: "1px solid rgba(34,197,94,0.3)",
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          The #1 Minecraft PE Addon Platform
        </div>

        {/* Headline */}
        <h1
          className="text-4xl md:text-6xl font-bold mb-4 leading-tight"
          style={{ fontFamily: "Poppins, Inter, sans-serif" }}
        >
          Discover the Best <span className="text-gradient">Minecraft PE</span>{" "}
          Addons
        </h1>

        {/* Subtext */}
        <p
          className="text-lg md:text-xl mb-10 max-w-2xl mx-auto"
          style={{ color: "#9CA3AF" }}
        >
          Browse Multiple addons, maps, shaders, and texture packs created by
          the community. Download, share, and level up your Minecraft
          experience.
        </p>

        {/* Search bar */}
        <form onSubmit={handleSearch} className="mb-8 max-w-2xl mx-auto">
          <div className="relative flex items-center">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10"
              size={20}
              style={{ color: "#9CA3AF" }}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search addons, maps, shaders, texture packs..."
              className="w-full pl-12 pr-36 py-4 text-base rounded-2xl transition-all"
              style={{
                backgroundColor: "rgba(17,24,39,0.9)",
                border: "2px solid #1F2937",
                color: "#E5E7EB",
                backdropFilter: "blur(8px)",
              }}
              aria-label="Search addons"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="absolute right-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-50"
              style={{ backgroundColor: "#22C55E", color: "#0F172A" }}
              aria-label="Search"
            >
              {isSearching ? (
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" />
              ) : (
                "Search"
              )}
            </button>
          </div>
        </form>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-12">
          <a
            href="/browse"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl text-base font-semibold btn-primary-glow"
            style={{ backgroundColor: "#22C55E", color: "#0F172A" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#4ADE80";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "#22C55E";
            }}
          >
            <Package size={20} />
            Browse Addons
          </a>
          <a
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl text-base font-semibold btn-primary-glow"
            style={{
              backgroundColor: "rgba(34,197,94,0.1)",
              color: "#22C55E",
              border: "1px solid rgba(34,197,94,0.3)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "rgba(34,197,94,0.2)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "rgba(34,197,94,0.1)";
            }}
          >
            <Layers size={20} />
            Upload Content
          </a>
        </div>

        {/* Stats */}
        <div className="flex flex-wrap justify-center gap-8">
          {statItems.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-2">
              <Icon size={18} style={{ color: "#22C55E" }} />
              <StatValue
                value={value}
                isLoading={statsLoading}
                isError={statsError}
              />
              <span className="text-sm" style={{ color: "#9CA3AF" }}>
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
