import { ScrollArea } from "@/components/ui/scroll-area";

export const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "Addons", label: "Addons" },
  { id: "Texture Pack", label: "Texture Pack" },
  { id: "Shader", label: "Shader" },
  { id: "Map", label: "Map" },
  { id: "Scripts", label: "Scripts" },
];

interface CategoryStripProps {
  activeCategory: string;
  onCategoryChange: (category: string) => void;
}

export default function CategoryStrip({
  activeCategory,
  onCategoryChange,
}: CategoryStripProps) {
  return (
    <div
      className="w-full overflow-x-auto scrollbar-hide"
      style={{ WebkitOverflowScrolling: "touch" }}
    >
      <div className="flex gap-2 pb-1 min-w-max px-1">
        {CATEGORIES.map(({ id, label }) => (
          <button
            type="button"
            key={id}
            onClick={() => onCategoryChange(id)}
            className={`category-pill ${activeCategory === id ? "active" : ""}`}
            aria-pressed={activeCategory === id}
            aria-label={`Filter by ${label}`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
