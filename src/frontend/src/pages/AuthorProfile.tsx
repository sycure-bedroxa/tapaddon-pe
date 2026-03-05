import { Skeleton } from "@/components/ui/skeleton";
import { Link, useParams } from "@tanstack/react-router";
import { CheckCircle, ExternalLink } from "lucide-react";
import { useMemo } from "react";
import AddonGrid from "../components/home/AddonGrid";
import { useGetAuthor, useGetAuthorAddons } from "../hooks/useQueries";

function ProfileSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-10 animate-fade-in">
      <div className="flex items-start gap-6 mb-10">
        <Skeleton
          className="w-24 h-24 rounded-2xl"
          style={{ backgroundColor: "#1F2937" }}
        />
        <div className="flex-1 space-y-3">
          <Skeleton
            className="h-7 w-48 rounded"
            style={{ backgroundColor: "#1F2937" }}
          />
          <Skeleton
            className="h-4 w-full max-w-md rounded"
            style={{ backgroundColor: "#1F2937" }}
          />
          <Skeleton
            className="h-4 w-3/4 rounded"
            style={{ backgroundColor: "#1F2937" }}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholder, index is stable
            key={i}
            className="h-64 rounded-xl"
            style={{ backgroundColor: "#1F2937" }}
          />
        ))}
      </div>
    </div>
  );
}

export default function AuthorProfile() {
  const { id } = useParams({ from: "/author/$id" });
  const authorId = BigInt(id);

  const { data: author, isLoading: authorLoading } = useGetAuthor(authorId);
  const { data: addons = [], isLoading: addonsLoading } =
    useGetAuthorAddons(authorId);

  const approvedAddons = useMemo(
    () => addons.filter((a) => a.status.__kind__ === "approved"),
    [addons],
  );

  const totalDownloads = useMemo(
    () => approvedAddons.reduce((sum, a) => sum + Number(a.downloadCount), 0),
    [approvedAddons],
  );

  if (authorLoading) return <ProfileSkeleton />;

  if (!author) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">👤</div>
        <h2 className="text-2xl font-bold mb-2" style={{ color: "#E5E7EB" }}>
          Author Not Found
        </h2>
        <p style={{ color: "#9CA3AF" }}>This author profile doesn't exist.</p>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: "#0F172A", minHeight: "100vh" }}>
      {/* Profile header */}
      <div
        className="py-12 px-4"
        style={{
          background:
            "linear-gradient(135deg, #0B3D2E 0%, #14532D 30%, #0F172A 70%)",
          borderBottom: "1px solid #1F2937",
        }}
      >
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Avatar */}
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl font-bold shrink-0 overflow-hidden"
              style={{ backgroundColor: "#22C55E", color: "#0F172A" }}
            >
              {author.avatarUrl ? (
                <img
                  src={author.avatarUrl}
                  alt={author.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                author.username[0]?.toUpperCase()
              )}
            </div>

            {/* Info */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold" style={{ color: "#E5E7EB" }}>
                  {author.username}
                </h1>
                {author.verified && (
                  <span className="verified-badge">
                    <CheckCircle size={12} />
                    Verified Creator
                  </span>
                )}
              </div>

              {author.bio && (
                <p
                  className="text-sm mb-3 max-w-xl"
                  style={{ color: "#9CA3AF" }}
                >
                  {author.bio}
                </p>
              )}

              {/* Social links */}
              {author.socialLinks.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {author.socialLinks.map(([platform, url]) => (
                    <a
                      key={platform}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                      style={{
                        backgroundColor: "#111827",
                        color: "#9CA3AF",
                        border: "1px solid #1F2937",
                      }}
                    >
                      <ExternalLink size={12} />
                      {platform}
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="flex gap-6 sm:flex-col sm:gap-3 sm:text-right">
              <div>
                <div
                  className="text-2xl font-bold"
                  style={{ color: "#22C55E" }}
                >
                  {approvedAddons.length}
                </div>
                <div className="text-xs" style={{ color: "#9CA3AF" }}>
                  Addons
                </div>
              </div>
              <div>
                <div
                  className="text-2xl font-bold"
                  style={{ color: "#22C55E" }}
                >
                  {totalDownloads.toLocaleString()}
                </div>
                <div className="text-xs" style={{ color: "#9CA3AF" }}>
                  Downloads
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Addons grid */}
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-8">
        <h2 className="text-xl font-bold mb-6" style={{ color: "#E5E7EB" }}>
          Addons by {author.username}
        </h2>
        <AddonGrid
          addons={approvedAddons}
          isLoading={addonsLoading}
          emptyMessage="This creator hasn't published any addons yet."
        />
      </div>
    </div>
  );
}
