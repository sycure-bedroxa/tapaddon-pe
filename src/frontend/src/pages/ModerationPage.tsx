import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  ShieldOff,
  Star,
  StarOff,
  Trash2,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { Addon } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useApproveAddon,
  useGetAllAddons,
  useGetModerationQueue,
  useHideAddon,
  useIsCallerAdmin,
  useRejectAddon,
  useSetFeatured,
  useTerminateAddon,
  useUnhideAddon,
} from "../hooks/useQueries";

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ addon }: { addon: Addon }) {
  if (addon.isHidden) {
    return (
      <Badge className="gap-1 text-xs bg-orange-500/20 text-orange-300 border-orange-500/30">
        <EyeOff className="w-3 h-3" /> Hidden
      </Badge>
    );
  }
  switch (addon.status.__kind__) {
    case "approved":
      return (
        <Badge className="gap-1 text-xs bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
          <CheckCircle2 className="w-3 h-3" /> Approved
        </Badge>
      );
    case "pending":
      return (
        <Badge className="gap-1 text-xs bg-amber-500/20 text-amber-300 border-amber-500/30">
          <Loader2 className="w-3 h-3 animate-spin" /> Pending
        </Badge>
      );
    case "rejected":
      return (
        <Badge className="gap-1 text-xs bg-red-500/20 text-red-300 border-red-500/30">
          <XCircle className="w-3 h-3" /> Rejected
        </Badge>
      );
    case "draft":
      return (
        <Badge className="gap-1 text-xs bg-slate-500/20 text-slate-300 border-slate-500/30">
          Draft
        </Badge>
      );
    default:
      return null;
  }
}

// ── Thumbnail ─────────────────────────────────────────────────────────────────
function AddonThumbnail({ addon, small }: { addon: Addon; small?: boolean }) {
  const url = addon.thumbnail?.getDirectURL() ?? addon.thumbnailUrl ?? null;
  const cls = small
    ? "w-20 aspect-video rounded-lg overflow-hidden shrink-0"
    : "w-full aspect-video rounded-lg overflow-hidden shrink-0 sm:w-44";
  return (
    <div className={cls} style={{ backgroundColor: "#1F2937" }}>
      {url ? (
        <img
          src={url}
          alt={addon.title}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <ShieldOff size={small ? 14 : 20} style={{ color: "#374151" }} />
        </div>
      )}
    </div>
  );
}

// ── Pending card ──────────────────────────────────────────────────────────────
function PendingAddonCard({ addon, index }: { addon: Addon; index: number }) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const approve = useApproveAddon();
  const reject = useRejectAddon();
  const terminate = useTerminateAddon();
  const hide = useHideAddon();

  const isActing =
    approve.isPending ||
    reject.isPending ||
    terminate.isPending ||
    hide.isPending;

  const handleApprove = () => approve.mutate(addon.id);
  const handleReject = () => {
    if (!rejectReason.trim()) return;
    reject.mutate({ id: addon.id, reason: rejectReason.trim() });
    setRejectOpen(false);
    setRejectReason("");
  };
  const handleTerminate = () => terminate.mutate(addon.id);
  const handleHide = () => hide.mutate(addon.id);

  const descExcerpt =
    addon.description.length > 200
      ? `${addon.description.slice(0, 200)}…`
      : addon.description;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ delay: Math.min(index * 0.04, 0.4) }}
      data-ocid={`moderation.pending.item.${index + 1}`}
      className="rounded-xl p-4 flex flex-col sm:flex-row gap-4"
      style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
    >
      <AddonThumbnail addon={addon} />

      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <h3 className="font-semibold text-sm" style={{ color: "#E5E7EB" }}>
              {addon.title}
            </h3>
            <p className="text-xs mt-0.5" style={{ color: "#9CA3AF" }}>
              Author #{addon.authorId.toString()}
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            {addon.categories.slice(0, 3).map((cat) => (
              <Badge
                key={cat}
                className="text-xs bg-green-500/10 text-green-400 border-green-500/20"
              >
                {cat}
              </Badge>
            ))}
          </div>
        </div>

        <p className="text-xs leading-relaxed" style={{ color: "#6B7280" }}>
          {descExcerpt}
        </p>

        {/* Reject input (inline) */}
        <AnimatePresence>
          {rejectOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-2 overflow-hidden"
            >
              <Textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection…"
                className="text-xs resize-none"
                rows={2}
                data-ocid={`moderation.pending.textarea.${index + 1}`}
                style={{
                  backgroundColor: "#0F172A",
                  border: "1px solid #374151",
                  color: "#E5E7EB",
                }}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleReject}
                  disabled={!rejectReason.trim() || reject.isPending}
                  data-ocid={`moderation.pending.confirm_button.${index + 1}`}
                  className="text-xs"
                >
                  {reject.isPending ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <XCircle className="w-3 h-3 mr-1" />
                  )}
                  Confirm Reject
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setRejectOpen(false);
                    setRejectReason("");
                  }}
                  data-ocid={`moderation.pending.cancel_button.${index + 1}`}
                  className="text-xs"
                  style={{ color: "#9CA3AF" }}
                >
                  Cancel
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action row */}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            size="sm"
            onClick={handleApprove}
            disabled={isActing}
            data-ocid={`moderation.pending.primary_button.${index + 1}`}
            className="text-xs font-semibold"
            style={{ backgroundColor: "#22C55E", color: "#0F172A" }}
          >
            {approve.isPending ? (
              <Loader2 className="w-3 h-3 animate-spin mr-1" />
            ) : (
              <CheckCircle2 className="w-3 h-3 mr-1" />
            )}
            Approve
          </Button>

          {!rejectOpen && (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setRejectOpen(true)}
              disabled={isActing}
              data-ocid={`moderation.pending.secondary_button.${index + 1}`}
              className="text-xs"
            >
              <XCircle className="w-3 h-3 mr-1" />
              Reject
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={handleHide}
            disabled={isActing}
            data-ocid={`moderation.pending.edit_button.${index + 1}`}
            className="text-xs"
            style={{
              borderColor: "#374151",
              color: "#F59E0B",
              backgroundColor: "transparent",
            }}
          >
            {hide.isPending ? (
              <Loader2 className="w-3 h-3 animate-spin mr-1" />
            ) : (
              <EyeOff className="w-3 h-3 mr-1" />
            )}
            Hide
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={handleTerminate}
            disabled={isActing}
            data-ocid={`moderation.pending.delete_button.${index + 1}`}
            className="text-xs"
            style={{ color: "#EF4444" }}
          >
            {terminate.isPending ? (
              <Loader2 className="w-3 h-3 animate-spin mr-1" />
            ) : (
              <Trash2 className="w-3 h-3 mr-1" />
            )}
            Terminate
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ── All Mods row ──────────────────────────────────────────────────────────────
function AllModRow({ addon, index }: { addon: Addon; index: number }) {
  const hide = useHideAddon();
  const unhide = useUnhideAddon();
  const terminate = useTerminateAddon();
  const setFeatured = useSetFeatured();

  const isActing =
    hide.isPending ||
    unhide.isPending ||
    terminate.isPending ||
    setFeatured.isPending;

  const handleHideToggle = () => {
    if (addon.isHidden) {
      unhide.mutate(addon.id);
    } else {
      hide.mutate(addon.id);
    }
  };

  const handleFeatureToggle = () => {
    setFeatured.mutate({ id: addon.id, featured: !addon.featured });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: Math.min(index * 0.015, 0.3) }}
      data-ocid={`moderation.all.item.${index + 1}`}
      className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-3 rounded-xl"
      style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
    >
      <AddonThumbnail addon={addon} small />

      <div className="flex-1 min-w-0">
        <p
          className="text-sm font-medium truncate"
          style={{ color: "#E5E7EB" }}
        >
          {addon.title}
        </p>
        <p className="text-xs truncate mt-0.5" style={{ color: "#6B7280" }}>
          Author #{addon.authorId.toString()} ·{" "}
          {addon.categories.slice(0, 2).join(", ")}
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap shrink-0">
        <StatusBadge addon={addon} />
        {addon.featured && (
          <Badge className="text-xs bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
            <Star className="w-3 h-3 mr-1" />
            Featured
          </Badge>
        )}

        {/* Hide / Unhide */}
        <Button
          size="sm"
          variant="ghost"
          onClick={handleHideToggle}
          disabled={isActing}
          data-ocid={`moderation.all.toggle.${index + 1}`}
          className="h-7 px-2 text-xs"
          style={{ color: addon.isHidden ? "#22C55E" : "#F59E0B" }}
          title={addon.isHidden ? "Unhide" : "Hide"}
        >
          {hide.isPending || unhide.isPending ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : addon.isHidden ? (
            <Eye className="w-3 h-3" />
          ) : (
            <EyeOff className="w-3 h-3" />
          )}
        </Button>

        {/* Feature / Unfeature */}
        <Button
          size="sm"
          variant="ghost"
          onClick={handleFeatureToggle}
          disabled={isActing}
          data-ocid={`moderation.all.secondary_button.${index + 1}`}
          className="h-7 px-2 text-xs"
          style={{ color: addon.featured ? "#6B7280" : "#FBBF24" }}
          title={addon.featured ? "Unfeature" : "Feature"}
        >
          {setFeatured.isPending ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : addon.featured ? (
            <StarOff className="w-3 h-3" />
          ) : (
            <Star className="w-3 h-3" />
          )}
        </Button>

        {/* Terminate */}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => terminate.mutate(addon.id)}
          disabled={isActing}
          data-ocid={`moderation.all.delete_button.${index + 1}`}
          className="h-7 px-2 text-xs"
          style={{ color: "#EF4444" }}
          title="Terminate"
        >
          {terminate.isPending ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Trash2 className="w-3 h-3" />
          )}
        </Button>
      </div>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
type StatusFilter =
  | "all"
  | "approved"
  | "pending"
  | "draft"
  | "rejected"
  | "hidden";

export default function ModerationPage() {
  const { identity } = useInternetIdentity();
  const { data: isAdmin, isLoading: adminLoading } = useIsCallerAdmin();
  const { data: queue, isLoading: queueLoading } = useGetModerationQueue();
  const { data: allAddons, isLoading: allLoading } = useGetAllAddons();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [titleFilter, setTitleFilter] = useState("");

  // Guard: not authenticated
  if (!identity) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div
          className="rounded-2xl p-8 max-w-md w-full text-center space-y-4"
          style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          data-ocid="moderation.login.panel"
        >
          <Lock size={40} style={{ color: "#9CA3AF" }} className="mx-auto" />
          <h2 className="text-xl font-bold" style={{ color: "#E5E7EB" }}>
            Login Required
          </h2>
          <p className="text-sm" style={{ color: "#9CA3AF" }}>
            You must be logged in to access the moderation panel.
          </p>
        </div>
      </div>
    );
  }

  // Guard: authenticated but not admin
  if (!adminLoading && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div
          className="rounded-2xl p-8 max-w-md w-full text-center space-y-4"
          style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          data-ocid="moderation.access_denied.panel"
        >
          <AlertTriangle
            size={40}
            style={{ color: "#EF4444" }}
            className="mx-auto"
          />
          <h2 className="text-xl font-bold" style={{ color: "#E5E7EB" }}>
            Access Denied
          </h2>
          <p className="text-sm" style={{ color: "#9CA3AF" }}>
            Only platform admins can access this panel. You can claim admin
            access from your profile page if no admin has been set yet.
          </p>
        </div>
      </div>
    );
  }

  // Derive filtered + searched list
  const filteredAddons = (allAddons ?? []).filter((addon) => {
    const matchesStatus =
      statusFilter === "all"
        ? true
        : statusFilter === "hidden"
          ? addon.isHidden
          : addon.status.__kind__ === statusFilter && !addon.isHidden;

    const matchesTitle = titleFilter.trim()
      ? addon.title.toLowerCase().includes(titleFilter.toLowerCase())
      : true;

    return matchesStatus && matchesTitle;
  });

  const countByStatus = (key: StatusFilter) => {
    if (key === "all") return (allAddons ?? []).length;
    if (key === "hidden")
      return (allAddons ?? []).filter((a) => a.isHidden).length;
    return (allAddons ?? []).filter(
      (a) => a.status.__kind__ === key && !a.isHidden,
    ).length;
  };

  const statusFilters: { key: StatusFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "approved", label: "Approved" },
    { key: "pending", label: "Pending" },
    { key: "draft", label: "Draft" },
    { key: "rejected", label: "Rejected" },
    { key: "hidden", label: "Hidden" },
  ];

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0F172A" }}>
      <div className="max-w-5xl mx-auto px-4 py-10">
        {/* Page header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: "rgba(34,197,94,0.15)" }}
            >
              <ShieldCheck size={20} style={{ color: "#22C55E" }} />
            </div>
            <div>
              <h1 className="text-2xl font-bold" style={{ color: "#E5E7EB" }}>
                Moderation Panel
              </h1>
              <p className="text-sm" style={{ color: "#9CA3AF" }}>
                Review, approve, and manage addon submissions
              </p>
            </div>
          </div>

          {/* Quick stats */}
          <div className="flex flex-wrap gap-3 mt-4">
            <div
              className="rounded-xl px-4 py-2 text-sm"
              style={{
                backgroundColor: "#111827",
                border: "1px solid #1F2937",
                color: "#9CA3AF",
              }}
            >
              <span style={{ color: "#22C55E", fontWeight: 700 }}>
                {queue?.length ?? 0}
              </span>{" "}
              pending review
            </div>
            <div
              className="rounded-xl px-4 py-2 text-sm"
              style={{
                backgroundColor: "#111827",
                border: "1px solid #1F2937",
                color: "#9CA3AF",
              }}
            >
              <span style={{ color: "#E5E7EB", fontWeight: 700 }}>
                {allAddons?.length ?? 0}
              </span>{" "}
              total addons
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList
            className="w-full sm:w-auto"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <TabsTrigger
              value="pending"
              data-ocid="moderation.pending.tab"
              className="text-sm data-[state=active]:bg-green-500/20 data-[state=active]:text-green-400"
            >
              Pending Review
              {(queue?.length ?? 0) > 0 && (
                <span
                  className="ml-2 inline-flex items-center justify-center w-4 h-4 rounded-full text-xs font-bold"
                  style={{ backgroundColor: "#22C55E", color: "#0F172A" }}
                >
                  {queue!.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="all"
              data-ocid="moderation.all.tab"
              className="text-sm data-[state=active]:bg-green-500/20 data-[state=active]:text-green-400"
            >
              All Mods
            </TabsTrigger>
          </TabsList>

          {/* ── Pending Review ────────────────────────────────────────────── */}
          <TabsContent value="pending" className="space-y-4">
            {queueLoading ? (
              <div
                className="flex items-center justify-center gap-2 py-12"
                style={{ color: "#9CA3AF" }}
                data-ocid="moderation.pending.loading_state"
              >
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm">Loading queue…</span>
              </div>
            ) : !queue || queue.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-2xl p-14 text-center"
                style={{
                  backgroundColor: "#111827",
                  border: "1px solid #1F2937",
                }}
                data-ocid="moderation.pending.empty_state"
              >
                <CheckCircle2
                  size={40}
                  className="mx-auto mb-3"
                  style={{ color: "#22C55E" }}
                />
                <p
                  className="text-base font-semibold"
                  style={{ color: "#E5E7EB" }}
                >
                  Queue is clear!
                </p>
                <p className="text-sm mt-1" style={{ color: "#9CA3AF" }}>
                  No addons are waiting for review right now.
                </p>
              </motion.div>
            ) : (
              <AnimatePresence mode="popLayout">
                <div className="space-y-3">
                  {queue.map((addon, i) => (
                    <PendingAddonCard
                      key={addon.id.toString()}
                      addon={addon}
                      index={i}
                    />
                  ))}
                </div>
              </AnimatePresence>
            )}
          </TabsContent>

          {/* ── All Mods ──────────────────────────────────────────────────── */}
          <TabsContent value="all" className="space-y-4">
            {/* Status filter pills */}
            <div
              className="flex flex-wrap gap-2"
              data-ocid="moderation.all.filter.tab"
            >
              {statusFilters.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className="px-3 py-1.5 rounded-full text-xs font-medium transition-all"
                  style={
                    statusFilter === key
                      ? { backgroundColor: "#22C55E", color: "#0F172A" }
                      : {
                          backgroundColor: "#111827",
                          color: "#9CA3AF",
                          border: "1px solid #1F2937",
                        }
                  }
                >
                  {label}
                  {key !== "all" && (
                    <span className="ml-1 opacity-60">
                      ({countByStatus(key)})
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Title search */}
            <Input
              placeholder="Filter by title…"
              value={titleFilter}
              onChange={(e) => setTitleFilter(e.target.value)}
              data-ocid="moderation.all.search_input"
              className="text-sm"
              style={{
                backgroundColor: "#111827",
                border: "1px solid #1F2937",
                color: "#E5E7EB",
              }}
            />

            {allLoading ? (
              <div
                className="flex items-center justify-center gap-2 py-12"
                style={{ color: "#9CA3AF" }}
                data-ocid="moderation.all.loading_state"
              >
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm">Loading all mods…</span>
              </div>
            ) : filteredAddons.length === 0 ? (
              <div
                className="rounded-2xl p-14 text-center"
                style={{
                  backgroundColor: "#111827",
                  border: "1px solid #1F2937",
                }}
                data-ocid="moderation.all.empty_state"
              >
                <ShieldOff
                  size={36}
                  className="mx-auto mb-3"
                  style={{ color: "#374151" }}
                />
                <p className="text-sm" style={{ color: "#9CA3AF" }}>
                  No addons match this filter.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredAddons.map((addon, i) => (
                  <AllModRow
                    key={addon.id.toString()}
                    addon={addon}
                    index={i}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
