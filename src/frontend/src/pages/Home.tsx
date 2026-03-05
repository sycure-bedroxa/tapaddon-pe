import { useCallback, useMemo, useState } from "react";
import type { Addon, Author } from "../backend";
import AddonGrid from "../components/home/AddonGrid";
import CategoryStrip from "../components/home/CategoryStrip";
import FilterBar, { type SortOption } from "../components/home/FilterBar";
import Hero from "../components/home/Hero";
import {
  useGetAddons,
  useGetAuthors,
  useGetFeaturedAddons,
} from "../hooks/useQueries";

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

export default function Home() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [mcVersion, setMcVersion] = useState("All Versions");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: allAddons = [], isLoading: addonsLoading } = useGetAddons();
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

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  return (
    <div style={{ backgroundColor: "#0F172A", minHeight: "100vh" }}>
      <Hero onSearch={handleSearch} />

      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-8">
        {/* Category + Filter bar */}
        <div
          className="flex flex-col gap-4 mb-8 p-4 rounded-xl sticky top-16 z-10"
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

        {/* Results */}
        <AddonGrid
          addons={filteredAddons}
          authors={authorsMap}
          isLoading={addonsLoading}
          emptyMessage="No addons found. Try different filters or check back later."
        />
      </div>
    </div>
  );
}
