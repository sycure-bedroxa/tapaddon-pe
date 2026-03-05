import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";
import React from "react";
import { MINECRAFT_VERSIONS } from "../../lib/minecraftVersions";

export type SortOption = "newest" | "popular" | "downloads" | "rating" | "name";

const SORT_LABELS: Record<SortOption, string> = {
  newest: "Newest",
  popular: "Most Popular",
  downloads: "Most Downloads",
  rating: "Top Rated",
  name: "Name (A-Z)",
};

interface FilterBarProps {
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  // Legacy single-version props (kept for backward compat)
  mcVersion?: string;
  onMcVersionChange?: (version: string) => void;
  // Multi-version props
  selectedVersions?: string[];
  onVersionsChange?: (versions: string[]) => void;
}

export default function FilterBar({
  sortBy,
  onSortChange,
  mcVersion,
  onMcVersionChange,
  selectedVersions,
  onVersionsChange,
}: FilterBarProps) {
  // Normalise: support both single-value (legacy) and multi-value version props
  const activeVersions: string[] = selectedVersions
    ? selectedVersions
    : mcVersion && mcVersion !== "All Versions"
      ? [mcVersion]
      : [];

  const handleVersionToggle = (version: string) => {
    if (onVersionsChange) {
      if (activeVersions.includes(version)) {
        onVersionsChange(activeVersions.filter((v) => v !== version));
      } else {
        onVersionsChange([...activeVersions, version]);
      }
    } else if (onMcVersionChange) {
      // Legacy single-select behaviour
      onMcVersionChange(
        activeVersions.includes(version) ? "All Versions" : version,
      );
    }
  };

  const handleClearVersions = () => {
    if (onVersionsChange) {
      onVersionsChange([]);
    } else if (onMcVersionChange) {
      onMcVersionChange("All Versions");
    }
  };

  const isDefault = sortBy === "newest" && activeVersions.length === 0;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <SlidersHorizontal className="w-4 h-4 text-muted-foreground shrink-0" />

      {/* Sort dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5 h-8">
            {SORT_LABELS[sortBy] ?? "Sort"}
            <ChevronDown className="w-3.5 h-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Sort By</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {(Object.keys(SORT_LABELS) as SortOption[]).map((opt) => (
            <DropdownMenuItem
              key={opt}
              onClick={() => onSortChange(opt)}
              className={sortBy === opt ? "bg-muted" : ""}
            >
              {SORT_LABELS[opt]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Minecraft version filter */}
      {(onMcVersionChange || onVersionsChange) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5 h-8">
              MC Version
              {activeVersions.length > 0 && (
                <span className="ml-1 bg-primary/20 text-primary text-xs px-1.5 py-0.5 rounded-full">
                  {activeVersions.length}
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="w-48 max-h-72 overflow-y-auto"
          >
            <DropdownMenuLabel>Minecraft Version</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {activeVersions.length > 0 && (
              <>
                <DropdownMenuItem
                  onClick={handleClearVersions}
                  className="text-xs text-muted-foreground"
                >
                  Clear all ({activeVersions.length})
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            {MINECRAFT_VERSIONS.map((version) => (
              <DropdownMenuCheckboxItem
                key={version}
                checked={activeVersions.includes(version)}
                onCheckedChange={() => handleVersionToggle(version)}
                className="text-sm font-mono"
              >
                {version}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Reset */}
      {!isDefault && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onSortChange("newest");
            handleClearVersions();
          }}
          className="gap-1.5 h-8 text-muted-foreground"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </Button>
      )}
    </div>
  );
}
