import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Download, Zap } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import type { Addon } from "../../backend";
import { useIncrementDownload } from "../../hooks/useQueries";
import { resolveMediaUrl } from "../../utils/BlobStorageService";
import { trackAddonDownload } from "../../utils/analytics";
import StarRating from "../shared/StarRating";

interface FeaturedCarouselProps {
  addons: Addon[];
}

function formatDownloads(count: bigint | number): string {
  const n = Number(count);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

export default function FeaturedCarousel({ addons }: FeaturedCarouselProps) {
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const incrementDownload = useIncrementDownload();

  const total = addons.length;

  const prev = () => setCurrent((c) => (c - 1 + total) % total);
  const next = () => setCurrent((c) => (c + 1) % total);

  // biome-ignore lint/correctness/useExhaustiveDependencies: next is intentionally excluded; it is recreated on every render and including it would cause infinite restarts
  useEffect(() => {
    if (total <= 1) return;
    timerRef.current = setInterval(next, 5000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [total]);

  const resetTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(next, 5000);
  };

  const handlePrev = () => {
    prev();
    resetTimer();
  };
  const handleNext = () => {
    next();
    resetTimer();
  };

  if (total === 0) return null;

  const addon = addons[current];
  const addonThumbnail =
    resolveMediaUrl(addon.thumbnail, addon.thumbnailUrl) ||
    "/assets/generated/addon-placeholder.dim_400x300.png";

  return (
    <section
      aria-label="Featured addons carousel"
      className="relative overflow-hidden rounded-xl border border-brand-border bg-brand-card"
    >
      <div className="relative aspect-[16/7] sm:aspect-[16/6]">
        {/* Background image */}
        <img
          src={addonThumbnail}
          alt={`Featured: ${addon.title}`}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          crossOrigin="anonymous"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
          onError={(e) => {
            const img = e.target as HTMLImageElement;
            if (img.crossOrigin) {
              img.removeAttribute("crossorigin");
              img.src = addonThumbnail;
            } else {
              img.src = "/assets/generated/addon-placeholder.dim_400x300.png";
            }
          }}
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-brand-bg via-brand-bg/80 to-transparent" />

        {/* Content */}
        <div className="absolute inset-0 flex items-center">
          <div className="px-6 sm:px-10 max-w-lg">
            <div className="flex items-center gap-2 mb-3">
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-neon text-brand-bg text-xs font-bold">
                <Zap className="w-3 h-3" /> Featured
              </span>
              {addon.categories[0] && (
                <span className="px-2 py-0.5 rounded text-xs bg-brand-surface border border-brand-border text-brand-muted">
                  {addon.categories[0]}
                </span>
              )}
            </div>

            <h2 className="headline text-3xl sm:text-4xl text-brand-text mb-2 leading-tight">
              {addon.title}
            </h2>

            <p className="text-brand-muted text-sm mb-4 line-clamp-2">
              {addon.description ||
                "Discover this amazing addon for Minecraft Bedrock Edition."}
            </p>

            <div className="flex items-center gap-4 mb-5">
              <div className="flex items-center gap-1.5 text-brand-muted text-sm">
                <Download className="w-4 h-4" />
                <span>{formatDownloads(addon.downloadCount)} downloads</span>
              </div>
              <StarRating rating={addon.rating} size="md" />
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/addon/$slug"
                params={{ slug: addon.slug }}
                className="btn-neon px-5 py-2.5 rounded text-sm font-semibold"
              >
                View Addon
              </Link>
              <button
                type="button"
                onClick={() => {
                  incrementDownload.mutate(addon.id);
                  trackAddonDownload(addon.id);
                }}
                aria-label={`Download ${addon.title}`}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded text-sm font-medium border border-brand-border text-brand-muted hover:border-neon hover:text-neon transition-colors"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
            </div>
          </div>
        </div>

        {/* Navigation arrows */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous featured addon"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-brand-bg/80 border border-brand-border flex items-center justify-center text-brand-muted hover:text-neon hover:border-neon transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next featured addon"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-brand-bg/80 border border-brand-border flex items-center justify-center text-brand-muted hover:text-neon hover:border-neon transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Dots */}
        {total > 1 && (
          <div
            className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5"
            role="tablist"
            aria-label="Carousel navigation"
          >
            {addons.map((_, i) => (
              <button
                type="button"
                // biome-ignore lint/suspicious/noArrayIndexKey: carousel dot index is stable position-based key
                key={i}
                role="tab"
                aria-selected={i === current}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => {
                  setCurrent(i);
                  resetTimer();
                }}
                className={`w-2 h-2 rounded-full transition-all duration-200 ${
                  i === current
                    ? "bg-neon w-5 shadow-neon-sm"
                    : "bg-brand-border hover:bg-brand-muted"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
