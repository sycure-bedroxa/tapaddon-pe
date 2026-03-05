import type { ExternalBlob } from "@/backend";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { useState } from "react";

function ImgWithFallback({
  src,
  alt,
  className,
  style,
}: {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <img
      src={src}
      alt={alt}
      loading="eager"
      decoding="async"
      referrerPolicy="no-referrer"
      crossOrigin="anonymous"
      className={className}
      style={style}
      onError={(e) => {
        const img = e.target as HTMLImageElement;
        if (img.crossOrigin) {
          img.removeAttribute("crossorigin");
          img.src = src;
        }
      }}
    />
  );
}

interface ScreenshotCarouselProps {
  screenshots: Array<ExternalBlob>;
  thumbnail?: ExternalBlob;
  thumbnailUrl?: string;
  title?: string;
}

function getUrl(s: ExternalBlob | string): string {
  if (typeof s === "string") return s;
  return s.getDirectURL();
}

export default function ScreenshotCarousel({
  screenshots,
  thumbnail,
  thumbnailUrl,
  title = "Screenshot",
}: ScreenshotCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Build the full list: thumbnail first (if any), then screenshots
  const allImages: Array<ExternalBlob | string> = [];
  if (thumbnail) {
    allImages.push(thumbnail);
  } else if (thumbnailUrl) {
    allImages.push(thumbnailUrl);
  }
  for (const s of screenshots) allImages.push(s);

  if (allImages.length === 0) return null;

  const prev = () =>
    setActiveIndex((i) => (i - 1 + allImages.length) % allImages.length);
  const next = () => setActiveIndex((i) => (i + 1) % allImages.length);

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const lightboxPrev = () =>
    setLightboxIndex((i) => (i - 1 + allImages.length) % allImages.length);
  const lightboxNext = () =>
    setLightboxIndex((i) => (i + 1) % allImages.length);

  return (
    <div className="space-y-3">
      {/* Main image - 16:9 */}
      <div
        className="relative w-full rounded-xl overflow-hidden group cursor-zoom-in"
        style={{ paddingBottom: "56.25%", backgroundColor: "#111827" }}
      >
        <ImgWithFallback
          src={getUrl(allImages[activeIndex])}
          alt={`${title} ${activeIndex + 1}`}
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Clickable overlay to open lightbox */}
        <button
          type="button"
          className="absolute inset-0 w-full h-full cursor-zoom-in bg-transparent"
          aria-label="Open screenshot lightbox"
          onClick={() => openLightbox(activeIndex)}
        />
        {/* Zoom hint */}
        <div
          className="absolute top-3 right-3 rounded-lg p-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <ZoomIn className="w-4 h-4 text-white" />
        </div>
        {/* Nav arrows */}
        {allImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 text-white rounded-full p-1.5 transition-colors"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              aria-label="Previous screenshot"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-white rounded-full p-1.5 transition-colors"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              aria-label="Next screenshot"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
        {/* Counter */}
        {allImages.length > 1 && (
          <div
            className="absolute bottom-3 right-3 text-white text-xs px-2 py-1 rounded-full"
            style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          >
            {activeIndex + 1} / {allImages.length}
          </div>
        )}
      </div>

      {/* Thumbnail strip */}
      {allImages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {allImages.map((s, i) => (
            <button
              type="button"
              // biome-ignore lint/suspicious/noArrayIndexKey: image index is stable position-based key
              key={i}
              onClick={() => setActiveIndex(i)}
              className={`shrink-0 w-16 h-10 rounded-md overflow-hidden border-2 transition-all ${
                i === activeIndex
                  ? "opacity-100"
                  : "opacity-50 hover:opacity-80"
              }`}
              style={{
                borderColor: i === activeIndex ? "#22C55E" : "transparent",
              }}
              aria-label={`View screenshot ${i + 1}`}
            >
              <ImgWithFallback
                src={getUrl(s)}
                alt={`Thumb ${i + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent
          className="max-w-5xl w-full p-2 border-white/10"
          style={{ backgroundColor: "rgba(0,0,0,0.95)" }}
        >
          <div className="relative">
            <ImgWithFallback
              src={getUrl(allImages[lightboxIndex])}
              alt={`${title} ${lightboxIndex + 1}`}
              className="w-full max-h-[80vh] object-contain rounded-lg"
            />
            {allImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={lightboxPrev}
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-white rounded-full p-2 transition-colors"
                  style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={lightboxNext}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-white rounded-full p-2 transition-colors"
                  style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
                  aria-label="Next image"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
            <div
              className="absolute bottom-3 left-1/2 -translate-x-1/2 text-white text-sm px-3 py-1 rounded-full"
              style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
            >
              {lightboxIndex + 1} / {allImages.length}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
