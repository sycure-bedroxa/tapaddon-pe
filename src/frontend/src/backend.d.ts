import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export type AddonId = bigint;
export type Time = bigint;
export interface Comment {
    id: bigint;
    authorId: AuthorId;
    body: string;
    createdAt: Time;
    addonId: AddonId;
    rating?: bigint;
}
export type AddonSlug = string;
export interface Author {
    id: AuthorId;
    bio: string;
    principal: Principal;
    verified: boolean;
    username: string;
    socialLinks: Array<[string, string]>;
    avatarUrl: string;
}
export interface Addon {
    id: AddonId;
    categories: Array<string>;
    pendingReview: boolean;
    status: AddonStatus;
    directDownloadRef?: ExternalBlob;
    title: string;
    featured: boolean;
    thumbnail?: ExternalBlob;
    thumbnailUrl?: string;
    authorId: AuthorId;
    slug: AddonSlug;
    tags: Array<string>;
    downloadLink?: string;
    downloadType: DownloadType;
    description: string;
    screenshots: Array<ExternalBlob>;
    isHidden: boolean;
    downloadCount: bigint;
    rating?: bigint;
}
export type AddonStatus = {
    __kind__: "pending";
    pending: null;
} | {
    __kind__: "approved";
    approved: null;
} | {
    __kind__: "rejected";
    rejected: string;
} | {
    __kind__: "draft";
    draft: null;
};
export interface Version {
    changelog: string;
    mcVersion: string;
    createdAt: Time;
    versionString: string;
    fileSize: bigint;
    addonId: AddonId;
    fileUrl: string;
}
export type AuthorId = bigint;
export interface PlatformStats {
    totalAddons: bigint;
    totalUniqueAuthors: bigint;
    totalDownloads: bigint;
}
export interface UserProfile {
    bio: string;
    username: string;
    avatarUrl: string;
    profilePicture?: ExternalBlob;
}
export enum DownloadType {
    directFile = "directFile",
    externalLink = "externalLink"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addVersion(addonId: AddonId, versionString: string, fileUrl: string, fileSize: bigint, mcVersion: string, changelog: string): Promise<void>;
    approveAddon(id: AddonId): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    changeUsername(newUsername: string): Promise<void>;
    claimAdmin(): Promise<void>;
    createUserWithUsername(username: string): Promise<void>;
    deleteComment(commentId: bigint): Promise<void>;
    followAuthor(authorId: AuthorId): Promise<void>;
    getAddon(slug: string): Promise<Addon>;
    getAddons(): Promise<Array<Addon>>;
    getAllAddons(): Promise<Array<Addon>>;
    getAuthor(id: AuthorId): Promise<Author>;
    getAuthorAddons(authorId: AuthorId): Promise<Array<Addon>>;
    getCallerAuthorAddons(): Promise<Array<Addon>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getComments(addonId: AddonId): Promise<Array<Comment>>;
    getFeaturedAddons(): Promise<Array<Addon>>;
    getFollowedAuthors(): Promise<Array<AuthorId>>;
    getModerationQueue(): Promise<Array<Addon>>;
    getPlatformStats(): Promise<PlatformStats>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getVersions(addonId: AddonId): Promise<Array<Version>>;
    hideAddon(id: AddonId): Promise<void>;
    incrementDownload(addonId: AddonId): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    publishAddon(id: AddonId): Promise<void>;
    registerAuthor(username: string, bio: string): Promise<AuthorId>;
    rejectAddon(id: AddonId, reason: string): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    searchAddons(searchText: string): Promise<Array<Addon>>;
    setDraft(id: AddonId): Promise<void>;
    setFeatured(id: AddonId, featured: boolean): Promise<void>;
    submitAddon(title: string, description: string, categories: Array<string>, tags: Array<string>, downloadType: DownloadType, downloadLink: string | null, directDownloadRef: ExternalBlob | null, thumbnail: ExternalBlob | null, thumbnailUrl: string | null, screenshots: Array<ExternalBlob>): Promise<AddonId>;
    submitComment(addonId: AddonId, body: string, rating: bigint | null): Promise<bigint>;
    terminateAddon(id: AddonId): Promise<void>;
    unhideAddon(id: AddonId): Promise<void>;
    updateAddon(id: AddonId, title: string, description: string, categories: Array<string>, tags: Array<string>, downloadType: DownloadType, downloadLink: string | null, directDownloadRef: ExternalBlob | null, thumbnail: ExternalBlob | null, thumbnailUrl: string | null, screenshots: Array<ExternalBlob>): Promise<void>;
    updateProfilePicture(blob: ExternalBlob): Promise<void>;
}
