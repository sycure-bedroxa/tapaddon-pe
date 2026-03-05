import { Link } from "@tanstack/react-router";
import { CheckCircle, Clock, Download, EyeOff, Star } from "lucide-react";
import React from "react";
import type { Addon, Author } from "../../backend";
import { resolveAuthorUsername, useGetAuthor } from "../../hooks/useQueries";
import { resolveMediaUrl } from "../../utils/BlobStorageService";

interface AddonCardProps {
  addon: Addon;
  author?: Author;
}

function AuthorName({ authorId }: { authorId: bigint }) {
  const { data: author, isLoading } = useGetAuthor(authorId);

  if (isLoading) {
    return (
      <span className="inline-block h-3 w-16 animate-pulse rounded bg-muted-foreground/20" />
    );
  }

  const name = resolveAuthorUsername(author);

  return (
    <span className="flex items-center gap-1">
      {name}
      {author?.verified && <CheckCircle className="h-3 w-3 text-primary" />}
    </span>
  );
}

export default function AddonCard({ addon }: AddonCardProps) {
  const thumbnailSrc =
    resolveMediaUrl(addon.thumbnail, addon.thumbnailUrl) ||
    "/assets/generated/addon-placeholder.dim_400x300.png";

  const statusLabel = () => {
    if (!addon.status) return null;
    switch (addon.status.__kind__) {
      case "pending":
        return (
          <span className="flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-medium text-amber-300">
            <Clock className="h-3 w-3" />
            Pending
          </span>
        );
      case "draft":
        return (
          <span className="rounded-full bg-muted/60 px-2 py-0.5 text-xs font-medium text-muted-foreground">
            Draft
          </span>
        );
      case "rejected":
        return (
          <span className="rounded-full bg-destructive/20 px-2 py-0.5 text-xs font-medium text-destructive">
            Rejected
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <Link
      to="/addon/$slug"
      params={{ slug: addon.slug }}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 card-enter"
    >
      {/* Thumbnail */}
      <div className="relative aspect-video overflow-hidden bg-muted">
        <img
          src={thumbnailSrc}
          alt={addon.title}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          crossOrigin="anonymous"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={(e) => {
            const img = e.target as HTMLImageElement;
            // If crossOrigin caused the failure, retry without it
            if (img.crossOrigin) {
              img.removeAttribute("crossorigin");
              img.src = thumbnailSrc;
            } else {
              img.src = "/assets/generated/addon-placeholder.dim_400x300.png";
            }
          }}
        />
        {addon.featured && (
          <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
            Featured
          </span>
        )}
        {addon.isHidden && (
          <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-destructive/80 px-2 py-0.5 text-xs font-medium text-white">
            <EyeOff className="h-3 w-3" />
            Hidden
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-semibold text-foreground group-hover:text-primary">
            {addon.title}
          </h3>
          {statusLabel()}
        </div>

        {/* Author */}
        <p className="mb-2 text-xs text-muted-foreground">
          by <AuthorName authorId={addon.authorId} />
        </p>

        {/* Categories */}
        {addon.categories.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1">
            {addon.categories.slice(0, 2).map((cat) => (
              <span
                key={cat}
                className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
              >
                {cat}
              </span>
            ))}
          </div>
        )}

        {/* Stats */}
        <div className="mt-auto flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Download className="h-3 w-3" />
            {Number(addon.downloadCount).toLocaleString()}
          </span>
          {addon.rating && (
            <span className="flex items-center gap-1">
              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
              {Number(addon.rating).toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
