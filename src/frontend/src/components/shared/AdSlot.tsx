import React from "react";

interface AdSlotProps {
  type: "leaderboard" | "sidebar";
  className?: string;
}

export default function AdSlot({ type, className = "" }: AdSlotProps) {
  const dimensions = {
    leaderboard: { width: 728, height: 90, label: "728×90" },
    sidebar: { width: 300, height: 250, label: "300×250" },
  };

  const { width, height, label } = dimensions[type];

  return (
    <div
      className={`flex items-center justify-center border border-brand-border/50 rounded bg-brand-surface/50 text-brand-muted text-xs ${className}`}
      style={{ width: `min(100%, ${width}px)`, height: `${height}px` }}
      aria-label={`Advertisement slot ${label}`}
      role="complementary"
    >
      <span className="opacity-40">Ad · {label}</span>
    </div>
  );
}
