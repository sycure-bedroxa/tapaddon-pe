import { CheckCircle, MessageSquare, Trash2 } from "lucide-react";
import type React from "react";
import { useState } from "react";
import type { Comment } from "../../backend";
import { useInternetIdentity } from "../../hooks/useInternetIdentity";
import {
  resolveAuthorUsername,
  useDeleteComment,
  useGetAuthor,
  useGetComments,
  useSubmitComment,
} from "../../hooks/useQueries";
import { Button } from "../ui/button";
import { Skeleton } from "../ui/skeleton";
import { Textarea } from "../ui/textarea";

interface CommentItemProps {
  comment: Comment;
  currentPrincipal?: string;
  onDelete: (commentId: bigint) => void;
  isDeleting: boolean;
}

function CommentAuthorName({ authorId }: { authorId: bigint }) {
  const { data: author, isLoading } = useGetAuthor(authorId);

  if (isLoading) {
    return <Skeleton className="inline-block h-3 w-20" />;
  }

  const name = resolveAuthorUsername(author);

  return (
    <span className="flex items-center gap-1">
      <span className="font-semibold text-foreground">{name}</span>
      {author?.verified && <CheckCircle className="h-3 w-3 text-primary" />}
    </span>
  );
}

function CommentItem({
  comment,
  currentPrincipal,
  onDelete,
  isDeleting,
}: CommentItemProps) {
  const { data: author } = useGetAuthor(comment.authorId);

  const isOwner =
    currentPrincipal && author
      ? author.principal.toString() === currentPrincipal
      : false;

  const timeAgo = (timestamp: bigint) => {
    const ms = Number(timestamp) / 1_000_000;
    const diff = Date.now() - ms;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return "just now";
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <CommentAuthorName authorId={comment.authorId} />
          <span className="text-xs text-muted-foreground">
            {timeAgo(comment.createdAt)}
          </span>
        </div>
        {isOwner && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={() => onDelete(comment.id)}
            disabled={isDeleting}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      {comment.rating && (
        <div className="mb-2 flex gap-0.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: star position index is stable
              key={i}
              className={
                i < Number(comment.rating)
                  ? "text-yellow-400"
                  : "text-muted-foreground/30"
              }
            >
              ★
            </span>
          ))}
        </div>
      )}
      <p className="text-sm text-foreground">{comment.body}</p>
    </div>
  );
}

interface CommentsSectionProps {
  addonId: bigint;
}

export default function CommentsSection({ addonId }: CommentsSectionProps) {
  const { identity } = useInternetIdentity();
  const { data: comments, isLoading } = useGetComments(addonId);
  const submitComment = useSubmitComment();
  const deleteComment = useDeleteComment();

  const [body, setBody] = useState("");
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);

  const currentPrincipal = identity?.getPrincipal().toString();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;

    await submitComment.mutateAsync({
      addonId,
      body: body.trim(),
      rating: rating > 0 ? BigInt(rating) : null,
    });

    setBody("");
    setRating(0);
  };

  const handleDelete = async (commentId: bigint) => {
    await deleteComment.mutateAsync(commentId);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">
          Comments {comments && comments.length > 0 && `(${comments.length})`}
        </h3>
      </div>

      {/* Submit form */}
      {identity ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-lg border border-border bg-card p-4"
        >
          <div className="flex items-center gap-1">
            <span className="text-sm text-muted-foreground mr-2">Rating:</span>
            {Array.from({ length: 5 }).map((_, i) => (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: star position index is stable
                key={i}
                type="button"
                className={`text-xl transition-colors ${
                  i < (hoverRating || rating)
                    ? "text-yellow-400"
                    : "text-muted-foreground/30"
                }`}
                onMouseEnter={() => setHoverRating(i + 1)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(i + 1)}
              >
                ★
              </button>
            ))}
            {rating > 0 && (
              <button
                type="button"
                className="ml-2 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setRating(0)}
              >
                Clear
              </button>
            )}
          </div>
          <Textarea
            placeholder="Share your thoughts..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            maxLength={1000}
          />
          <Button
            type="submit"
            disabled={submitComment.isPending || !body.trim()}
            size="sm"
          >
            {submitComment.isPending ? "Posting..." : "Post Comment"}
          </Button>
        </form>
      ) : (
        <p className="rounded-lg border border-border bg-muted/30 p-4 text-center text-sm text-muted-foreground">
          Log in to leave a comment.
        </p>
      )}

      {/* Comments list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : comments && comments.length > 0 ? (
        <div className="space-y-3">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id.toString()}
              comment={comment}
              currentPrincipal={currentPrincipal}
              onDelete={handleDelete}
              isDeleting={deleteComment.isPending}
            />
          ))}
        </div>
      ) : (
        <p className="text-center text-sm text-muted-foreground">
          No comments yet. Be the first to share your thoughts!
        </p>
      )}
    </div>
  );
}
