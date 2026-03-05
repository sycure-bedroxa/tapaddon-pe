import { Skeleton } from "@/components/ui/skeleton";
import type { Addon, Author } from "../../backend";
import AddonCard from "./AddonCard";

interface AddonGridProps {
  addons: Addon[];
  authors?: Map<string, Author>;
  isLoading?: boolean;
  emptyMessage?: string;
}

function AddonCardSkeleton() {
  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
    >
      {/* Thumbnail skeleton 16:9 */}
      <div style={{ paddingTop: "56.25%", position: "relative" }}>
        <Skeleton
          className="absolute inset-0 w-full h-full rounded-none"
          style={{ backgroundColor: "#1F2937" }}
        />
      </div>
      <div className="p-4 space-y-3">
        <Skeleton
          className="h-3 w-16 rounded-full"
          style={{ backgroundColor: "#1F2937" }}
        />
        <Skeleton
          className="h-5 w-full rounded"
          style={{ backgroundColor: "#1F2937" }}
        />
        <Skeleton
          className="h-4 w-24 rounded"
          style={{ backgroundColor: "#1F2937" }}
        />
        <Skeleton
          className="h-3 w-full rounded"
          style={{ backgroundColor: "#1F2937" }}
        />
        <Skeleton
          className="h-3 w-3/4 rounded"
          style={{ backgroundColor: "#1F2937" }}
        />
        <div className="flex justify-between pt-2">
          <Skeleton
            className="h-3 w-12 rounded"
            style={{ backgroundColor: "#1F2937" }}
          />
          <Skeleton
            className="h-3 w-12 rounded"
            style={{ backgroundColor: "#1F2937" }}
          />
        </div>
      </div>
    </div>
  );
}

export default function AddonGrid({
  addons,
  authors,
  isLoading = false,
  emptyMessage = "No addons found.",
}: AddonGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <AddonCardSkeleton
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholder, index is stable
            key={i}
          />
        ))}
      </div>
    );
  }

  if (addons.length === 0) {
    return (
      <div className="text-center py-20">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
          style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
        >
          <span className="text-3xl">📦</span>
        </div>
        <p className="text-lg font-semibold mb-2" style={{ color: "#E5E7EB" }}>
          Nothing here yet
        </p>
        <p className="text-sm" style={{ color: "#9CA3AF" }}>
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {addons.map((addon) => {
        const author = authors?.get(String(addon.authorId));
        return (
          <AddonCard key={String(addon.id)} addon={addon} author={author} />
        );
      })}
    </div>
  );
}
