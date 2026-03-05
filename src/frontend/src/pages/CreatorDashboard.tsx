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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Edit,
  Eye,
  EyeOff,
  FileWarning,
  Package,
  Plus,
  Shield,
  Star,
  StarOff,
  Trash2,
  XCircle,
} from "lucide-react";
import React, { useState } from "react";
import type { Addon } from "../backend";
import UploadForm from "../components/creator/UploadForm";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useApproveAddon,
  useGetCallerAuthorAddons,
  useGetModerationQueue,
  useHideAddon,
  useIsCallerAdmin,
  useRejectAddon,
  useSetFeatured,
  useTerminateAddon,
  useUnhideAddon,
} from "../hooks/useQueries";

function getStatusBadge(addon: Addon) {
  if (addon.isHidden) {
    return (
      <Badge variant="destructive" className="gap-1 text-xs">
        <EyeOff className="w-3 h-3" />
        Hidden by moderator
      </Badge>
    );
  }
  if (addon.pendingReview) {
    return (
      <Badge className="gap-1 text-xs bg-amber-500/20 text-amber-300 border-amber-500/30">
        <Clock className="w-3 h-3" />
        Pending file review
      </Badge>
    );
  }
  switch (addon.status.__kind__) {
    case "approved":
      return (
        <Badge className="gap-1 text-xs bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
          <CheckCircle className="w-3 h-3" />
          Approved
        </Badge>
      );
    case "pending":
      return (
        <Badge className="gap-1 text-xs bg-blue-500/20 text-blue-300 border-blue-500/30">
          <Clock className="w-3 h-3" />
          Pending review
        </Badge>
      );
    case "draft":
      return (
        <Badge variant="secondary" className="gap-1 text-xs">
          <Package className="w-3 h-3" />
          Draft
        </Badge>
      );
    case "rejected":
      return (
        <Badge variant="destructive" className="gap-1 text-xs">
          <XCircle className="w-3 h-3" />
          Rejected
        </Badge>
      );
    default:
      return null;
  }
}

export default function CreatorDashboard() {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const [rejectReason, setRejectReason] = useState("");
  const [rejectingId, setRejectingId] = useState<bigint | null>(null);
  const [editingAddon, setEditingAddon] = useState<Addon | null>(null);
  const [activeTab, setActiveTab] = useState("my-addons");

  // Use getCallerAuthorAddons to fetch only the current user's addons
  const { data: myAddons = [], isLoading: addonsLoading } =
    useGetCallerAuthorAddons();
  const { data: moderationQueue = [], isLoading: queueLoading } =
    useGetModerationQueue();
  const { data: isAdmin = false } = useIsCallerAdmin();

  const approveAddon = useApproveAddon();
  const rejectAddon = useRejectAddon();
  const terminateAddon = useTerminateAddon();
  const hideAddon = useHideAddon();
  const unhideAddon = useUnhideAddon();
  const setFeatured = useSetFeatured();

  // If not logged in
  if (!identity) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <Shield className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-foreground mb-2">
            Login Required
          </h2>
          <p className="text-muted-foreground mb-6">
            You need to be logged in to access the Creator Dashboard.
          </p>
          <Button onClick={() => navigate({ to: "/" })}>Go Home</Button>
        </div>
      </div>
    );
  }

  const handleApprove = async (id: bigint) => {
    try {
      await approveAddon.mutateAsync(id);
    } catch (err: any) {
      console.error("Approve error:", err);
    }
  };

  const handleReject = async (id: bigint) => {
    if (!rejectReason.trim()) return;
    try {
      await rejectAddon.mutateAsync({ id, reason: rejectReason });
      setRejectingId(null);
      setRejectReason("");
    } catch (err: any) {
      console.error("Reject error:", err);
    }
  };

  const handleTerminate = async (id: bigint) => {
    try {
      await terminateAddon.mutateAsync(id);
    } catch (err: any) {
      console.error("Terminate error:", err);
    }
  };

  const handleHide = async (id: bigint) => {
    try {
      await hideAddon.mutateAsync(id);
    } catch (err: any) {
      console.error("Hide error:", err);
    }
  };

  const handleUnhide = async (id: bigint) => {
    try {
      await unhideAddon.mutateAsync(id);
    } catch (err: any) {
      console.error("Unhide error:", err);
    }
  };

  const handleToggleFeatured = async (id: bigint, featured: boolean) => {
    try {
      await setFeatured.mutateAsync({ id, featured: !featured });
    } catch (err: any) {
      console.error("Feature toggle error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            Creator Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your addons and submissions
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="my-addons">My Addons</TabsTrigger>
            <TabsTrigger value="upload">
              <Plus className="w-4 h-4 mr-1" />
              Upload New
            </TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="moderation">
                <Shield className="w-4 h-4 mr-1" />
                Moderation
                {moderationQueue.length > 0 && (
                  <Badge className="ml-1.5 text-xs bg-primary/20 text-primary border-primary/30">
                    {moderationQueue.length}
                  </Badge>
                )}
              </TabsTrigger>
            )}
          </TabsList>

          {/* My Addons Tab */}
          <TabsContent value="my-addons">
            {addonsLoading ? (
              <div className="text-center py-12 text-muted-foreground">
                Loading your addons...
              </div>
            ) : myAddons.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground mb-4">
                  You haven't uploaded any addons yet
                </p>
                <Button onClick={() => setActiveTab("upload")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Upload Your First Addon
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {myAddons.map((addon) => (
                  <div
                    key={addon.id.toString()}
                    className="bg-card border border-border rounded-lg p-4 flex items-center gap-4"
                  >
                    {/* Thumbnail */}
                    <div className="w-16 h-16 rounded-lg bg-muted shrink-0 overflow-hidden">
                      {addon.thumbnail ? (
                        <img
                          src={addon.thumbnail.getDirectURL()}
                          alt={addon.title}
                          className="w-full h-full object-cover"
                        />
                      ) : addon.thumbnailUrl ? (
                        <img
                          src={addon.thumbnailUrl}
                          alt={addon.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="w-6 h-6 text-muted-foreground" />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-foreground truncate">
                          {addon.title}
                        </h3>
                        {getStatusBadge(addon)}
                        {addon.pendingReview && !addon.isHidden && (
                          <Badge className="gap-1 text-xs bg-amber-500/20 text-amber-300 border-amber-500/30">
                            <FileWarning className="w-3 h-3" />
                            File under review
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5 truncate">
                        {addon.description}
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span>{addon.downloadCount.toString()} downloads</span>
                        {addon.categories.length > 0 && (
                          <span>{addon.categories.join(", ")}</span>
                        )}
                      </div>
                      {addon.status.__kind__ === "rejected" && (
                        <p className="text-xs text-destructive mt-1">
                          Reason: {addon.status.rejected}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      {/* Edit button — only if not hidden by moderator */}
                      {!addon.isHidden && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingAddon(addon)}
                          className="gap-1"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          Edit
                        </Button>
                      )}

                      {/* View button */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate({ to: `/addon/${addon.slug}` })}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>

                      {/* Admin actions */}
                      {isAdmin && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              handleToggleFeatured(addon.id, addon.featured)
                            }
                            title={addon.featured ? "Unfeature" : "Feature"}
                          >
                            {addon.featured ? (
                              <StarOff className="w-3.5 h-3.5 text-amber-400" />
                            ) : (
                              <Star className="w-3.5 h-3.5" />
                            )}
                          </Button>

                          {addon.isHidden ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUnhide(addon.id)}
                              title="Unhide"
                            >
                              <Eye className="w-3.5 h-3.5 text-emerald-400" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleHide(addon.id)}
                              title="Hide"
                            >
                              <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                            </Button>
                          )}

                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Terminate"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Terminate Addon
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently remove "{addon.title}"
                                  from the platform. This action cannot be
                                  undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleTerminate(addon.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Terminate
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Upload Tab */}
          <TabsContent value="upload">
            <div className="bg-card border border-border rounded-lg p-6">
              <h2 className="text-xl font-bold text-foreground mb-6">
                Upload New Addon
              </h2>
              <UploadForm onSuccess={() => setActiveTab("my-addons")} />
            </div>
          </TabsContent>

          {/* Moderation Tab */}
          {isAdmin && (
            <TabsContent value="moderation">
              {queueLoading ? (
                <div className="text-center py-12 text-muted-foreground">
                  Loading moderation queue...
                </div>
              ) : moderationQueue.length === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    Moderation queue is empty
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {moderationQueue.map((addon) => (
                    <div
                      key={addon.id.toString()}
                      className="bg-card border border-border rounded-lg p-5"
                    >
                      <div className="flex items-start gap-4">
                        {/* Thumbnail */}
                        <div className="w-20 h-20 rounded-lg bg-muted shrink-0 overflow-hidden">
                          {addon.thumbnail ? (
                            <img
                              src={addon.thumbnail.getDirectURL()}
                              alt={addon.title}
                              className="w-full h-full object-cover"
                            />
                          ) : addon.thumbnailUrl ? (
                            <img
                              src={addon.thumbnailUrl}
                              alt={addon.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package className="w-8 h-8 text-muted-foreground" />
                            </div>
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h3 className="font-semibold text-foreground">
                              {addon.title}
                            </h3>
                            {addon.pendingReview && (
                              <Badge className="gap-1 text-xs bg-amber-500/20 text-amber-300 border-amber-500/30">
                                <FileWarning className="w-3 h-3" />
                                File update pending
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {addon.description}
                          </p>
                          {addon.categories.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {addon.categories.map((cat) => (
                                <Badge
                                  key={cat}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {cat}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Moderation Actions */}
                      <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border flex-wrap">
                        <Button
                          size="sm"
                          className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => handleApprove(addon.id)}
                          disabled={approveAddon.isPending}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Approve
                        </Button>

                        {rejectingId === addon.id ? (
                          <div className="flex items-center gap-2 flex-1">
                            <Input
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Rejection reason..."
                              className="h-8 text-sm"
                              autoFocus
                            />
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleReject(addon.id)}
                              disabled={
                                !rejectReason.trim() || rejectAddon.isPending
                              }
                            >
                              Confirm
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRejectingId(null);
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
                            className="gap-1"
                            onClick={() => setRejectingId(addon.id)}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1 ml-auto"
                          onClick={() =>
                            navigate({ to: `/addon/${addon.slug}` })
                          }
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>

        {/* Edit Addon Dialog */}
        {editingAddon && (
          <Dialog
            open={!!editingAddon}
            onOpenChange={(open) => !open && setEditingAddon(null)}
          >
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit: {editingAddon.title}</DialogTitle>
              </DialogHeader>
              <UploadForm
                editingAddon={editingAddon}
                onSuccess={() => setEditingAddon(null)}
                onCancel={() => setEditingAddon(null)}
              />
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
