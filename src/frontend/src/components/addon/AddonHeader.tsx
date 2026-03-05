import { Link } from "@tanstack/react-router";
import { CheckCircle, Download, Star, Tag } from "lucide-react";
import React from "react";
import type { Addon } from "../../backend";
import { resolveAuthorUsername, useGetAuthor } from "../../hooks/useQueries";
import { Skeleton } from "../ui/skeleton";

interface AddonHeaderProps {
  addon: Addon;
}

export default function AddonHeader({ addon }: AddonHeaderProps) {
  const { data: author, isLoading: authorLoading } = useGetAuthor(
    addon.authorId,
  );

  const thumbnailSrc = addon.thumbnail
    ? addon.thumbnail.getDirectURL()
    : addon.thumbnailUrl ||
      "/assets/generated/addon-placeholder.dim_400x300.png";

  const authorName = resolveAuthorUsername(author);

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      {/* Thumbnail */}
      <div className="shrink-0">
        <img
          src={thumbnailSrc}
          alt={addon.title}
          className="h-48 w-48 rounded-xl object-cover shadow-lg"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "/assets/generated/addon-placeholder.dim_400x300.png";
          }}
        />
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col justify-between">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-foreground">
            {addon.title}
          </h1>

          {/* Author */}
          <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
            <span>by</span>
            {authorLoading ? (
              <Skeleton className="h-4 w-24" />
            ) : (
              <Link
                to="/author/$id"
                params={{ id: addon.authorId.toString() }}
                className="flex items-center gap-1 font-medium text-primary hover:underline"
              >
                {authorName}
                {author?.verified && <CheckCircle className="h-4 w-4" />}
              </Link>
            )}
          </div>

          {/* Categories */}
          {addon.categories.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {addon.categories.map((cat) => (
                <span
                  key={cat}
                  className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                >
                  <Tag className="h-3 w-3" />
                  {cat}
                </span>
              ))}
            </div>
          )}

          {/* Tags */}
          {addon.tags.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1">
              {addon.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Download className="h-4 w-4" />
            {Number(addon.downloadCount).toLocaleString()} downloads
          </span>
          {addon.rating && (
            <span className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              {Number(addon.rating).toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
