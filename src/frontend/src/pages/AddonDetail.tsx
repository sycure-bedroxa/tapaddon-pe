import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle,
  ChevronLeft,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileWarning,
  Gamepad2,
  Star,
  Tag,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import React, { useState } from "react";
import ContentPanels from "../components/addon/ContentPanels";
import DownloadCTA from "../components/addon/DownloadCTA";
import ScreenshotCarousel from "../components/addon/ScreenshotCarousel";
import {
  resolveAuthorUsername,
  useApproveAddon,
  useGetAddon,
  useGetAuthor,
  useGetVersions,
  useHideAddon,
  useIsCallerAdmin,
  useRejectAddon,
  useSetFeatured,
  useTerminateAddon,
  useUnhideAddon,
} from "../hooks/useQueries";

export default function AddonDetail() {
  const { slug } = useParams({ from: "/addon/$slug" });
  const navigate = useNavigate();
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);

  const { data: addon, isLoading, error } = useGetAddon(slug);
  const { data: author, isLoading: authorLoading } = useGetAuthor(
    addon?.authorId,
  );
  const { data: versions = [] } = useGetVersions(addon?.id);
  const { data: isAdmin = false } = useIsCallerAdmin();

  const approveAddon = useApproveAddon();
  const rejectAddon = useRejectAddon();
  const terminateAddon = useTerminateAddon();
  const hideAddon = useHideAddon();
  const unhideAddon = useUnhideAddon();
  const setFeatured = useSetFeatured();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Loading addon...</div>
      </div>
    );
  }

  if (error || !addon) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-3" />
          <p className="text-foreground font-semibold">Addon not found</p>
          <Button
            variant="ghost"
            onClick={() => navigate({ to: "/" })}
            className="mt-4"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Home
          </Button>
        </div>
      </div>
    );
  }

  const latestVersion = versions[versions.length - 1];
  const authorName = resolveAuthorUsername(author);

  const handleApprove = async () => {
    try {
      await approveAddon.mutateAsync(addon.id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return;
    try {
      await rejectAddon.mutateAsync({ id: addon.id, reason: rejectReason });
      setShowRejectInput(false);
      setRejectReason("");
    } catch (err) {
      console.error(err);
    }
  };

  const handleTerminate = async () => {
    try {
      await terminateAddon.mutateAsync(addon.id);
      navigate({ to: "/dashboard" });
    } catch (err) {
      console.error(err);
    }
  };

  const handleHide = async () => {
    try {
      await hideAddon.mutateAsync(addon.id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUnhide = async () => {
    try {
      await unhideAddon.mutateAsync(addon.id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleFeatured = async () => {
    try {
      await setFeatured.mutateAsync({
        id: addon.id,
        featured: !addon.featured,
      });
    } catch (err) {
      console.error(err);
    }
  };

  // Parse MC versions from the latest version string (comma-separated)
  const mcVersionsList = latestVersion?.mcVersion
    ? latestVersion.mcVersion
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Back button */}
        <Button
          variant="ghost"
          onClick={() => navigate({ to: "/" })}
          className="mb-6 gap-1 text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Browse
        </Button>

        {/* Admin Moderation Bar */}
        {isAdmin && (
          <div className="mb-6 bg-card border border-border rounded-lg p-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-muted-foreground mr-2">
                Admin Controls:
              </span>

              {addon.status.__kind__ === "pending" && (
                <>
                  <Button
                    size="sm"
                    onClick={handleApprove}
                    disabled={approveAddon.isPending}
                    className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Approve
                  </Button>

                  {showRejectInput ? (
                    <div className="flex items-center gap-2">
                      <Input
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Rejection reason..."
                        className="text-sm h-8 w-48"
                      />
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={handleReject}
                        disabled={!rejectReason.trim() || rejectAddon.isPending}
                      >
                        Confirm
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setShowRejectInput(false);
                          setRejectReason("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setShowRejectInput(true)}
                      className="gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </Button>
                  )}
                </>
              )}

              {/* Hide / Unhide */}
              {addon.isHidden ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleUnhide}
                  disabled={unhideAddon.isPending}
                  className="gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Unhide
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleHide}
                  disabled={hideAddon.isPending}
                  className="gap-1"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  Hide
                </Button>
              )}

              {/* Featured toggle */}
              <Button
                size="sm"
                variant="outline"
                onClick={handleToggleFeatured}
                disabled={setFeatured.isPending}
                className="gap-1"
              >
                {addon.featured ? "Unfeature" : "Feature"}
              </Button>

              {/* Terminate */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1 border-destructive/50 text-destructive hover:bg-destructive/10 ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Terminate
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Terminate Addon</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently remove "{addon.title}" from the
                      platform. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleTerminate}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Terminate
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        )}

        {/* Status banners */}
        {addon.isHidden && (
          <div className="mb-6 bg-destructive/10 border border-destructive/30 rounded-lg p-4 flex items-center gap-3">
            <EyeOff className="w-5 h-5 text-destructive shrink-0" />
            <div>
              <p className="font-semibold text-destructive">
                Hidden by Moderator
              </p>
              <p className="text-sm text-muted-foreground">
                This addon has been hidden from public view by a moderator.
              </p>
            </div>
          </div>
        )}

        {addon.pendingReview && (
          <div className="mb-6 bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 flex items-center gap-3">
            <FileWarning className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <p className="font-semibold text-amber-300">
                Pending File Review
              </p>
              <p className="text-sm text-muted-foreground">
                A new file version is under moderation review. The current
                approved version is still available for download.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Screenshot carousel */}
            <ScreenshotCarousel
              screenshots={addon.screenshots}
              thumbnail={addon.thumbnail}
              thumbnailUrl={addon.thumbnailUrl}
              title={addon.title}
            />

            {/* Title and meta */}
            <div>
              <div className="flex items-start gap-3 flex-wrap">
                <h1 className="text-3xl font-bold text-foreground flex-1">
                  {addon.title}
                </h1>
                <div className="flex items-center gap-2 flex-wrap">
                  {addon.isHidden && (
                    <Badge variant="destructive" className="gap-1">
                      <EyeOff className="w-3 h-3" />
                      Hidden
                    </Badge>
                  )}
                  {addon.pendingReview && (
                    <Badge className="gap-1 bg-amber-500/20 text-amber-300 border-amber-500/30">
                      <FileWarning className="w-3 h-3" />
                      Pending Review
                    </Badge>
                  )}
                  {addon.featured && (
                    <Badge className="gap-1 bg-primary/20 text-primary border-primary/30">
                      <Star className="w-3 h-3" />
                      Featured
                    </Badge>
                  )}
                </div>
              </div>

              {/* Stats row */}
              <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground flex-wrap">
                <span className="flex items-center gap-1">
                  <Download className="w-4 h-4" />
                  {addon.downloadCount.toString()} downloads
                </span>
                {addon.rating && (
                  <span className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-amber-400" />
                    {addon.rating.toString()}
                  </span>
                )}
                {/* Author display with loading state */}
                <button
                  type="button"
                  onClick={() => navigate({ to: `/author/${addon.authorId}` })}
                  className="flex items-center gap-1 hover:text-foreground transition-colors"
                >
                  <User className="w-4 h-4" />
                  {authorLoading ? (
                    <Skeleton className="h-3 w-20 inline-block" />
                  ) : (
                    <span className="flex items-center gap-1">
                      {authorName}
                      {author?.verified && (
                        <CheckCircle className="w-3 h-3 text-primary" />
                      )}
                    </span>
                  )}
                </button>
                {latestVersion && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />v{latestVersion.versionString}
                  </span>
                )}
              </div>

              {/* Categories */}
              {addon.categories.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {addon.categories.map((cat) => (
                    <Badge key={cat} variant="outline">
                      {cat}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Tags */}
              {addon.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {addon.tags.map((tag) => (
                    <span
                      key={tag}
                      className="flex items-center gap-1 text-xs text-muted-foreground"
                    >
                      <Tag className="w-3 h-3" />
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Minecraft Versions */}
              {mcVersionsList.length > 0 && (
                <div className="mt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Gamepad2 className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">
                      Minecraft Versions
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {mcVersionsList.map((v) => (
                      <Badge
                        key={v}
                        variant="outline"
                        className="text-xs font-mono border-primary/30 text-primary"
                      >
                        {v}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Content panels (description, changelog, comments) */}
            <ContentPanels addon={addon} versions={versions} />
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <DownloadCTA addon={addon} latestVersion={latestVersion} />

            {/* Version history */}
            {versions.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-3 font-semibold text-foreground">
                  Version History
                </h3>
                <div className="space-y-2">
                  {[...versions].reverse().map((v, i) => (
                    <div
                      // biome-ignore lint/suspicious/noArrayIndexKey: version list has no stable id
                      key={i}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="font-mono text-foreground">
                        v{v.versionString}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {v.mcVersion}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
