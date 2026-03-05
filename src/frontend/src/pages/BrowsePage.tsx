import { useSearch } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import type { Addon, Author } from "../backend";
import AddonGrid from "../components/home/AddonGrid";
import CategoryStrip from "../components/home/CategoryStrip";
import FilterBar, { type SortOption } from "../components/home/FilterBar";
import { useGetAddons, useGetAuthors } from "../hooks/useQueries";

function sortAddons(addons: Addon[], sortBy: SortOption): Addon[] {
  return [...addons].sort((a, b) => {
    switch (sortBy) {
      case "downloads":
      case "popular":
        return Number(b.downloadCount) - Number(a.downloadCount);
      case "rating":
        return Number(b.rating ?? 0) - Number(a.rating ?? 0);
      case "name":
        return a.title.localeCompare(b.title);
      default:
        return Number(b.id) - Number(a.id);
    }
  });
}

export default function BrowsePage() {
  const searchParams = useSearch({ strict: false }) as any;
  const initialQuery = searchParams?.q ?? "";

  const [activeCategory, setActiveCategory] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [mcVersion, setMcVersion] = useState("All Versions");
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  const { data: allAddons = [], isLoading } = useGetAddons();
  const { data: authorsArray = [] } = useGetAuthors();

  const authorsMap = useMemo(() => {
    const map = new Map<string, Author>();
    for (const a of authorsArray) map.set(String(a.id), a);
    return map;
  }, [authorsArray]);

  const approvedAddons = useMemo(
    () =>
      allAddons.filter((a) => a.status.__kind__ === "approved" && !a.isHidden),
    [allAddons],
  );

  const filteredAddons = useMemo(() => {
    let result = approvedAddons;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q)) ||
          a.categories.some((c) => c.toLowerCase().includes(q)),
      );
    }

    if (activeCategory !== "all") {
      result = result.filter((a) =>
        a.categories.some(
          (c) => c.toLowerCase() === activeCategory.toLowerCase(),
        ),
      );
    }

    if (mcVersion !== "All Versions") {
      result = result.filter((a) =>
        a.tags.some((t) => t.toLowerCase().includes(mcVersion.toLowerCase())),
      );
    }

    return sortAddons(result, sortBy);
  }, [approvedAddons, searchQuery, activeCategory, sortBy, mcVersion]);

  return (
    <div style={{ backgroundColor: "#0F172A", minHeight: "100vh" }}>
      {/* Page header */}
      <div
        className="py-10 px-4"
        style={{
          background:
            "linear-gradient(135deg, #0B3D2E 0%, #14532D 30%, #0F172A 70%)",
          borderBottom: "1px solid #1F2937",
        }}
      >
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-2" style={{ color: "#E5E7EB" }}>
            Browse Addons
          </h1>
          <p className="text-base" style={{ color: "#9CA3AF" }}>
            Discover thousands of community-created Minecraft PE addons, maps,
            shaders, and more.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-8">
        {/* Search */}
        <div className="mb-6">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search addons..."
            className="w-full max-w-lg px-4 py-3 rounded-xl text-sm"
            style={{
              backgroundColor: "#111827",
              border: "1px solid #1F2937",
              color: "#E5E7EB",
            }}
            aria-label="Search addons"
          />
        </div>

        {/* Category + Filter bar */}
        <div
          className="flex flex-col gap-4 mb-8 p-4 rounded-xl"
          style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
        >
          <CategoryStrip
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
          />
          <div style={{ borderTop: "1px solid #1F2937", paddingTop: "1rem" }}>
            <FilterBar
              sortBy={sortBy}
              onSortChange={setSortBy}
              mcVersion={mcVersion}
              onMcVersionChange={setMcVersion}
            />
          </div>
        </div>

        {/* Results count */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold" style={{ color: "#E5E7EB" }}>
            {activeCategory === "all" ? "All Addons" : activeCategory}
            {searchQuery && (
              <span
                className="ml-2 text-sm font-normal"
                style={{ color: "#9CA3AF" }}
              >
                — "{searchQuery}"
              </span>
            )}
          </h2>
          <span className="text-sm" style={{ color: "#9CA3AF" }}>
            {filteredAddons.length} result
            {filteredAddons.length !== 1 ? "s" : ""}
          </span>
        </div>

        <AddonGrid
          addons={filteredAddons}
          authors={authorsMap}
          isLoading={isLoading}
          emptyMessage="No addons match your search. Try different keywords or filters."
        />
      </div>
    </div>
  );
}
