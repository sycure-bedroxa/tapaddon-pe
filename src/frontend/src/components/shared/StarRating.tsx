import { Star } from "lucide-react";
import React from "react";

interface StarRatingProps {
  rating?: bigint | number | null;
  maxStars?: number;
  size?: "sm" | "md";
  interactive?: boolean;
  onRate?: (rating: number) => void;
}

export default function StarRating({
  rating,
  maxStars = 5,
  size = "sm",
  interactive = false,
  onRate,
}: StarRatingProps) {
  const numRating = rating ? Number(rating) : 0;
  const starSize = size === "sm" ? "w-3.5 h-3.5" : "w-5 h-5";

  return (
    <div
      className="flex items-center gap-0.5"
      role="img"
      aria-label={`Rating: ${numRating} out of ${maxStars} stars`}
    >
      {Array.from({ length: maxStars }).map((_, i) => (
        <button
          // biome-ignore lint/suspicious/noArrayIndexKey: star index is stable and position-based
          key={i}
          type={interactive ? "button" : "button"}
          onClick={interactive && onRate ? () => onRate(i + 1) : undefined}
          className={
            interactive
              ? "cursor-pointer hover:scale-110 transition-transform"
              : "cursor-default"
          }
          aria-label={interactive ? `Rate ${i + 1} stars` : undefined}
          tabIndex={interactive ? 0 : -1}
        >
          <Star
            className={`${starSize} ${i < numRating ? "fill-neon text-neon" : "fill-transparent text-brand-border"}`}
          />
        </button>
      ))}
    </div>
  );
}
