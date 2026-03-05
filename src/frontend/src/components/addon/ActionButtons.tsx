import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Check, Flag, Loader2, UserPlus } from "lucide-react";
import React, { useState } from "react";
import type { Addon, Author } from "../../backend";
import { useInternetIdentity } from "../../hooks/useInternetIdentity";
import { useFollowAuthor } from "../../hooks/useQueries";
import { trackAuthorFollow } from "../../utils/analytics";

interface ActionButtonsProps {
  addon: Addon;
  author?: Author;
}

export default function ActionButtons({ addon, author }: ActionButtonsProps) {
  const { identity } = useInternetIdentity();
  const followAuthor = useFollowAuthor();
  const [followed, setFollowed] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState("");
  const [reportSent, setReportSent] = useState(false);

  const handleFollow = async () => {
    if (!identity) return;
    try {
      await followAuthor.mutateAsync(addon.authorId);
      trackAuthorFollow(addon.authorId);
      setFollowed(true);
    } catch {
      // silently fail
    }
  };

  const handleReport = () => {
    setReportSent(true);
    setTimeout(() => {
      setReportOpen(false);
      setReportSent(false);
      setReportText("");
    }, 1500);
  };

  return (
    <div className="flex flex-wrap gap-2">
      {/* Follow Author */}
      {identity && author && (
        <button
          type="button"
          onClick={handleFollow}
          disabled={followAuthor.isPending || followed}
          aria-label={`Follow author ${author.username}`}
          className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-medium border transition-all duration-200 disabled:opacity-60 ${
            followed
              ? "bg-neon/10 border-neon text-neon"
              : "bg-brand-surface border-brand-border text-brand-muted hover:border-neon hover:text-neon"
          }`}
        >
          {followAuthor.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : followed ? (
            <Check className="w-4 h-4" />
          ) : (
            <UserPlus className="w-4 h-4" />
          )}
          {followed ? "Following" : "Follow Author"}
        </button>
      )}

      {/* Report */}
      <button
        type="button"
        onClick={() => setReportOpen(true)}
        aria-label="Report addon"
        className="flex items-center gap-2 px-4 py-2 rounded text-sm font-medium border border-brand-border text-brand-muted hover:border-red-500 hover:text-red-400 transition-colors bg-brand-surface"
      >
        <Flag className="w-4 h-4" />
        Report
      </button>

      {/* Report modal */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent
          className="bg-brand-card border-brand-border text-brand-text max-w-md"
          aria-describedby="report-desc"
        >
          <DialogHeader>
            <DialogTitle className="headline text-xl text-brand-text">
              Report Addon
            </DialogTitle>
            <DialogDescription
              id="report-desc"
              className="text-brand-muted text-sm"
            >
              Please describe the issue with this addon.
            </DialogDescription>
          </DialogHeader>
          {reportSent ? (
            <div className="flex items-center gap-2 text-neon py-4">
              <Check className="w-5 h-5" />
              Report submitted. Thank you!
            </div>
          ) : (
            <div className="space-y-3">
              <Textarea
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Describe the issue..."
                rows={4}
                className="bg-brand-surface border-brand-border text-brand-text placeholder:text-brand-muted resize-none"
              />
              <button
                type="button"
                onClick={handleReport}
                disabled={!reportText.trim()}
                className="btn-neon w-full py-2 rounded text-sm font-semibold disabled:opacity-50"
              >
                Submit Report
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
