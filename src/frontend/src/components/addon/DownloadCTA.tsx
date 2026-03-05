import type { Addon } from "@/backend";
import { DownloadType } from "@/backend";
import { Button } from "@/components/ui/button";
import { useIncrementDownload } from "@/hooks/useQueries";
import { Download, ExternalLink, Loader2 } from "lucide-react";
import React from "react";

interface DownloadCTAProps {
  addon: Addon;
  latestVersion?: { fileUrl: string; versionString: string };
}

export default function DownloadCTA({
  addon,
  latestVersion,
}: DownloadCTAProps) {
  const { mutate: incrementDownload, isPending } = useIncrementDownload();

  const handleDownload = () => {
    incrementDownload(addon.id);

    if (
      addon.downloadType === DownloadType.externalLink &&
      addon.downloadLink
    ) {
      // External link — open directly
      window.open(addon.downloadLink, "_blank", "noopener,noreferrer");
    } else if (addon.downloadType === DownloadType.directFile) {
      // Direct file — prefer the stored ExternalBlob, fall back to version fileUrl
      if (addon.directDownloadRef) {
        window.open(
          addon.directDownloadRef.getDirectURL(),
          "_blank",
          "noopener,noreferrer",
        );
      } else if (latestVersion?.fileUrl) {
        window.open(latestVersion.fileUrl, "_blank", "noopener,noreferrer");
      }
    }
  };

  const isExternalLink = addon.downloadType === DownloadType.externalLink;

  // Determine if a download target is available
  const hasDownloadTarget = isExternalLink
    ? !!addon.downloadLink
    : !!(addon.directDownloadRef || latestVersion?.fileUrl);

  return (
    <div className="space-y-3">
      <Button
        onClick={handleDownload}
        disabled={isPending || !hasDownloadTarget}
        size="lg"
        className="w-full gap-2 font-semibold"
      >
        {isPending ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : isExternalLink ? (
          <ExternalLink className="w-5 h-5" />
        ) : (
          <Download className="w-5 h-5" />
        )}
        {isPending
          ? "Processing..."
          : isExternalLink
            ? "Download (External Link)"
            : latestVersion
              ? `Download v${latestVersion.versionString}`
              : "Download"}
      </Button>

      {!hasDownloadTarget && (
        <p className="text-xs text-muted-foreground text-center">
          No download available yet.
        </p>
      )}
    </div>
  );
}
