import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  Addon,
  Author,
  AuthorId,
  Comment,
  PlatformStats,
  UserProfile,
  Version,
} from "../backend";
import type { DownloadType } from "../backend";
import { useActor } from "./useActor";
import { useInternetIdentity } from "./useInternetIdentity";

const PLATFORM_OWNER =
  "qrmvs-h4de5-bfjkl-ygzfk-fz5nv-erscg-vhz2v-laitz-6cffo-ulcu6-dae";

// ── Actor-ready helper ────────────────────────────────────────────────────────

/**
 * Returns a function that, when called, polls for the actor to be non-null.
 * Use this inside mutation functions to avoid "Actor not available" errors
 * that occur when the actor hasn't finished initialising yet.
 */
function makeWaitForActor(
  getActor: () => ReturnType<typeof useActor>["actor"],
) {
  return (
    timeoutMs = 10_000,
  ): Promise<NonNullable<ReturnType<typeof useActor>["actor"]>> =>
    new Promise((resolve, reject) => {
      const deadline = Date.now() + timeoutMs;
      const poll = () => {
        const a = getActor();
        if (a) {
          resolve(a);
        } else if (Date.now() >= deadline) {
          reject(
            new Error(
              "Backend is not ready yet. Please wait a moment and try again.",
            ),
          );
        } else {
          setTimeout(poll, 150);
        }
      };
      poll();
    });
}

// ── Username Resolution Helper ────────────────────────────────────────────────

/**
 * Resolves an Author record to a display-friendly username.
 * Returns the stored username if it is set and not the default "Anonymous",
 * otherwise returns "Unknown Creator" as a safe fallback.
 */
export function resolveAuthorUsername(
  author: Author | null | undefined,
): string {
  if (!author) return "Unknown Creator";
  if (
    author.username &&
    author.username !== "Anonymous" &&
    author.username.trim() !== ""
  ) {
    return author.username;
  }
  return "Unknown Creator";
}

// ── User Profile ──────────────────────────────────────────────────────────────

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      const a = await waitForActor();
      await a.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

/**
 * Atomically creates a user profile with the given username, or updates the
 * username if a profile already exists. Prevents the 'Profile Not Found' error
 * that could occur with separate create + set-username calls.
 */
export function useCreateUserWithUsername() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (username: string) => {
      const a = await waitForActor();
      await a.createUserWithUsername(username);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
      queryClient.invalidateQueries({ queryKey: ["authors"] });
      queryClient.invalidateQueries({ queryKey: ["author"] });
      queryClient.invalidateQueries({ queryKey: ["authorByPrincipal"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorId"] });
    },
  });
}

export function useChangeUsername() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (newUsername: string) => {
      const a = await waitForActor();
      await a.changeUsername(newUsername);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useUpdateProfilePicture() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (blob: import("../backend").ExternalBlob) => {
      const a = await waitForActor();
      await a.updateProfilePicture(blob);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

// ── Admin ─────────────────────────────────────────────────────────────────────

/**
 * Determines admin status purely on the client by comparing the logged-in
 * Internet Identity principal against the hardcoded platform owner principal.
 * Does NOT call the backend, so it never fails due to a missing canister method.
 */
export function useIsCallerAdmin() {
  const { identity } = useInternetIdentity();

  const isAdmin =
    !!identity && identity.getPrincipal().toString() === PLATFORM_OWNER;

  return {
    data: isAdmin,
    isLoading: false,
    isFetched: true,
  };
}

// ── Authors ───────────────────────────────────────────────────────────────────

export function useGetAuthors() {
  const { actor, isFetching } = useActor();

  return useQuery<Author[]>({
    queryKey: ["authors"],
    queryFn: async () => {
      if (!actor) return [];
      const addons = await actor.getAddons();
      const authorIds = [...new Set(addons.map((a) => a.authorId))];
      const authorResults = await Promise.allSettled(
        authorIds.map((id) => actor.getAuthor(id)),
      );
      return authorResults
        .filter(
          (r): r is PromiseFulfilledResult<Author> => r.status === "fulfilled",
        )
        .map((r) => r.value);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAuthor(authorId: AuthorId | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<Author | null>({
    queryKey: ["author", authorId?.toString()],
    queryFn: async () => {
      if (!actor || authorId === undefined) return null;
      try {
        return await actor.getAuthor(authorId);
      } catch {
        return null;
      }
    },
    enabled: !!actor && !isFetching && authorId !== undefined,
  });
}

export function useGetAuthorByPrincipal() {
  const { actor, isFetching } = useActor();

  return useQuery<Author | null>({
    queryKey: ["authorByPrincipal"],
    queryFn: async () => {
      if (!actor) return null;
      try {
        const addons = await actor.getAddons();
        if (addons.length === 0) return null;
        return null;
      } catch {
        return null;
      }
    },
    enabled: !!actor && !isFetching,
  });
}

export function useRegisterAuthor() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async ({
      username,
      bio,
    }: { username: string; bio: string }) => {
      const a = await waitForActor();
      return a.registerAuthor(username, bio);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["authors"] });
      queryClient.invalidateQueries({ queryKey: ["authorByPrincipal"] });
      queryClient.invalidateQueries({ queryKey: ["author"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorId"] });
    },
  });
}

export function useFollowAuthor() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (authorId: AuthorId) => {
      const a = await waitForActor();
      await a.followAuthor(authorId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["followedAuthors"] });
    },
  });
}

// ── Addons ────────────────────────────────────────────────────────────────────

export function useGetAddons() {
  const { actor, isFetching } = useActor();

  return useQuery<Addon[]>({
    queryKey: ["addons"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAddons();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetCallerAuthorAddons() {
  const { actor, isFetching } = useActor();

  return useQuery<Addon[]>({
    queryKey: ["callerAuthorAddons"],
    queryFn: async () => {
      if (!actor) return [];
      try {
        return await actor.getCallerAuthorAddons();
      } catch {
        // If the user has no author record yet, return empty array
        return [];
      }
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAddon(slug: string) {
  const { actor, isFetching } = useActor();

  return useQuery<Addon | null>({
    queryKey: ["addon", slug],
    queryFn: async () => {
      if (!actor) return null;
      try {
        return await actor.getAddon(slug);
      } catch {
        return null;
      }
    },
    enabled: !!actor && !isFetching && !!slug,
  });
}

export function useGetFeaturedAddons() {
  const { actor, isFetching } = useActor();

  return useQuery<Addon[]>({
    queryKey: ["featuredAddons"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getFeaturedAddons();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAuthorAddons(authorId: AuthorId | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<Addon[]>({
    queryKey: ["authorAddons", authorId?.toString()],
    queryFn: async () => {
      if (!actor || authorId === undefined) return [];
      return actor.getAuthorAddons(authorId);
    },
    enabled: !!actor && !isFetching && authorId !== undefined,
  });
}

export function useSearchAddons(searchText: string) {
  const { actor, isFetching } = useActor();

  return useQuery<Addon[]>({
    queryKey: ["searchAddons", searchText],
    queryFn: async () => {
      if (!actor || !searchText) return [];
      return actor.searchAddons(searchText);
    },
    enabled: !!actor && !isFetching && !!searchText,
  });
}

export function useSubmitAddon() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (params: {
      title: string;
      description: string;
      categories: string[];
      tags: string[];
      downloadType: DownloadType;
      downloadLink: string | null;
      directDownloadRef: import("../backend").ExternalBlob | null;
      thumbnail: import("../backend").ExternalBlob | null;
      thumbnailUrl: string | null;
      screenshots: import("../backend").ExternalBlob[];
    }) => {
      const actor = await waitForActor();
      return actor.submitAddon(
        params.title,
        params.description,
        params.categories,
        params.tags,
        params.downloadType,
        params.downloadLink,
        params.directDownloadRef,
        params.thumbnail,
        params.thumbnailUrl,
        params.screenshots,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["authorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["platformStats"] });
    },
  });
}

export function useUpdateAddon() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (params: {
      id: bigint;
      title: string;
      description: string;
      categories: string[];
      tags: string[];
      downloadType: DownloadType;
      downloadLink: string | null;
      directDownloadRef: import("../backend").ExternalBlob | null;
      thumbnail: import("../backend").ExternalBlob | null;
      thumbnailUrl: string | null;
      screenshots: import("../backend").ExternalBlob[];
    }) => {
      const actor = await waitForActor();
      return actor.updateAddon(
        params.id,
        params.title,
        params.description,
        params.categories,
        params.tags,
        params.downloadType,
        params.downloadLink,
        params.directDownloadRef,
        params.thumbnail,
        params.thumbnailUrl,
        params.screenshots,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["authorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["addon"] });
    },
  });
}

export function usePublishAddon() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (id: bigint) => {
      const a = await waitForActor();
      return a.publishAddon(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["authorAddons"] });
    },
  });
}

export function useSetDraft() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (id: bigint) => {
      const a = await waitForActor();
      return a.setDraft(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["authorAddons"] });
    },
  });
}

export function useApproveAddon() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (id: bigint) => {
      const a = await waitForActor();
      return a.approveAddon(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["moderationQueue"] });
      queryClient.invalidateQueries({ queryKey: ["allAddons"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["authorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["platformStats"] });
    },
  });
}

export function useRejectAddon() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async ({ id, reason }: { id: bigint; reason: string }) => {
      const a = await waitForActor();
      return a.rejectAddon(id, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["moderationQueue"] });
      queryClient.invalidateQueries({ queryKey: ["allAddons"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["authorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["platformStats"] });
    },
  });
}

export function useTerminateAddon() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (id: bigint) => {
      const a = await waitForActor();
      return a.terminateAddon(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["moderationQueue"] });
      queryClient.invalidateQueries({ queryKey: ["allAddons"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["authorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["platformStats"] });
    },
  });
}

export function useHideAddon() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (id: bigint) => {
      const a = await waitForActor();
      return a.hideAddon(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["moderationQueue"] });
      queryClient.invalidateQueries({ queryKey: ["allAddons"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["authorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["platformStats"] });
    },
  });
}

export function useUnhideAddon() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (id: bigint) => {
      const a = await waitForActor();
      return a.unhideAddon(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["moderationQueue"] });
      queryClient.invalidateQueries({ queryKey: ["allAddons"] });
      queryClient.invalidateQueries({ queryKey: ["callerAuthorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["authorAddons"] });
      queryClient.invalidateQueries({ queryKey: ["platformStats"] });
    },
  });
}

export function useSetFeatured() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async ({ id, featured }: { id: bigint; featured: boolean }) => {
      const a = await waitForActor();
      return a.setFeatured(id, featured);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["featuredAddons"] });
    },
  });
}

// ── Versions ──────────────────────────────────────────────────────────────────

export function useGetVersions(addonId: bigint | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<Version[]>({
    queryKey: ["versions", addonId?.toString()],
    queryFn: async () => {
      if (!actor || addonId === undefined) return [];
      return actor.getVersions(addonId);
    },
    enabled: !!actor && !isFetching && addonId !== undefined,
  });
}

export function useAddVersion() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (params: {
      addonId: bigint;
      versionString: string;
      fileUrl: string;
      fileSize: bigint;
      mcVersion: string;
      changelog: string;
    }) => {
      const actor = await waitForActor();
      return actor.addVersion(
        params.addonId,
        params.versionString,
        params.fileUrl,
        params.fileSize,
        params.mcVersion,
        params.changelog,
      );
    },
    onSuccess: (_, params) => {
      queryClient.invalidateQueries({
        queryKey: ["versions", params.addonId.toString()],
      });
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["addon"] });
    },
  });
}

// ── Comments ──────────────────────────────────────────────────────────────────

export function useGetComments(addonId: bigint | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<Comment[]>({
    queryKey: ["comments", addonId?.toString()],
    queryFn: async () => {
      if (!actor || addonId === undefined) return [];
      return actor.getComments(addonId);
    },
    enabled: !!actor && !isFetching && addonId !== undefined,
  });
}

export function useSubmitComment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (params: {
      addonId: bigint;
      body: string;
      rating: bigint | null;
    }) => {
      const a = await waitForActor();
      return a.submitComment(params.addonId, params.body, params.rating);
    },
    onSuccess: (_, params) => {
      queryClient.invalidateQueries({
        queryKey: ["comments", params.addonId.toString()],
      });
    },
  });
}

export function useDeleteComment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (commentId: bigint) => {
      const a = await waitForActor();
      return a.deleteComment(commentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments"] });
    },
  });
}

// ── Downloads ─────────────────────────────────────────────────────────────────

export function useIncrementDownload() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);

  return useMutation({
    mutationFn: async (addonId: bigint) => {
      const a = await waitForActor();
      return a.incrementDownload(addonId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      queryClient.invalidateQueries({ queryKey: ["addon"] });
      queryClient.invalidateQueries({ queryKey: ["platformStats"] });
    },
  });
}

// ── Platform Stats ────────────────────────────────────────────────────────────

export function useHomeStats() {
  const { actor, isFetching } = useActor();

  return useQuery<PlatformStats | null>({
    queryKey: ["platformStats"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getPlatformStats();
    },
    enabled: !!actor && !isFetching,
  });
}

// ── Moderation ────────────────────────────────────────────────────────────────

export function useGetModerationQueue() {
  const { actor, isFetching } = useActor();

  return useQuery<Addon[]>({
    queryKey: ["moderationQueue"],
    queryFn: async () => {
      if (!actor) return [];
      try {
        return await actor.getModerationQueue();
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAllAddons() {
  const { actor, isFetching } = useActor();
  return useQuery<Addon[]>({
    queryKey: ["allAddons"],
    queryFn: async () => {
      if (!actor) return [];
      try {
        return await actor.getAllAddons();
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching,
  });
}

export function useClaimAdmin() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const waitForActor = makeWaitForActor(() => actor);
  return useMutation({
    mutationFn: async () => {
      const a = await waitForActor();
      await a.claimAdmin();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["isCallerAdmin"] });
    },
  });
}
