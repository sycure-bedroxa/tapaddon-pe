/**
 * BlobStorageService.ts
 *
 * Centralised service for all large data (photos, mod files, screenshots,
 * profile pictures) storage operations in TapAddon PE.
 *
 * All blobs uploaded through this service use the Caffeine ExternalBlob API
 * which routes files through the ICP blob-storage component.  The service adds:
 *  - Unified progress reporting (0–100)
 *  - Consistent error messages
 *  - Helpers for converting files → ExternalBlob and ExternalBlob → URL
 *  - A batch uploader for multiple files (e.g. screenshots)
 *  - Validation (file type, file size)
 */

import { ExternalBlob } from "../backend";

// ── Limits ────────────────────────────────────────────────────────────────────

/** Maximum file size for thumbnail images (5 MB). */
export const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;

/** Maximum file size for a single screenshot image (10 MB). */
export const MAX_SCREENSHOT_BYTES = 10 * 1024 * 1024;

/** Maximum file size for a mod / addon file (200 MB). */
export const MAX_MOD_FILE_BYTES = 200 * 1024 * 1024;

/** Maximum file size for a profile picture (5 MB). */
export const MAX_PROFILE_PICTURE_BYTES = 5 * 1024 * 1024;

/** Allowed MIME types for images. */
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
];

// ── Errors ────────────────────────────────────────────────────────────────────

export class BlobStorageError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "BlobStorageError";
  }
}

// ── Progress callback type ────────────────────────────────────────────────────

/** Called with a value between 0 and 100 as an upload progresses. */
export type ProgressCallback = (percentage: number) => void;

// ── Validation helpers ────────────────────────────────────────────────────────

/**
 * Validates an image file for type and size.
 * Throws a BlobStorageError on failure.
 */
export function validateImageFile(
  file: File,
  maxBytes = MAX_THUMBNAIL_BYTES,
): void {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new BlobStorageError(
      `Invalid image type "${file.type}". Allowed: JPEG, PNG, WebP, GIF.`,
    );
  }
  if (file.size > maxBytes) {
    const maxMb = (maxBytes / 1024 / 1024).toFixed(0);
    const sizeMb = (file.size / 1024 / 1024).toFixed(1);
    throw new BlobStorageError(
      `File is too large (${sizeMb} MB). Maximum allowed size is ${maxMb} MB.`,
    );
  }
}

/**
 * Validates a mod / addon file for size.
 * Throws a BlobStorageError on failure.
 */
export function validateModFile(file: File): void {
  if (file.size > MAX_MOD_FILE_BYTES) {
    const maxMb = (MAX_MOD_FILE_BYTES / 1024 / 1024).toFixed(0);
    const sizeMb = (file.size / 1024 / 1024).toFixed(1);
    throw new BlobStorageError(
      `Mod file is too large (${sizeMb} MB). Maximum allowed size is ${maxMb} MB.`,
    );
  }
}

// ── Single-file uploads ───────────────────────────────────────────────────────

/**
 * Converts a browser File into an ExternalBlob, with optional progress
 * reporting.  Validates the file as an image before converting.
 *
 * @param file       The browser File object to upload.
 * @param maxBytes   Maximum allowed byte size (defaults to thumbnail limit).
 * @param onProgress Optional callback (0–100).
 * @returns          A ready-to-use ExternalBlob.
 */
export async function uploadImageBlob(
  file: File,
  maxBytes = MAX_THUMBNAIL_BYTES,
  onProgress?: ProgressCallback,
): Promise<ExternalBlob> {
  try {
    validateImageFile(file, maxBytes);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let blob = ExternalBlob.fromBytes(bytes);
    if (onProgress) {
      blob = blob.withUploadProgress(onProgress);
    }
    return blob;
  } catch (err) {
    if (err instanceof BlobStorageError) throw err;
    throw new BlobStorageError(
      `Failed to prepare image "${file.name}" for upload.`,
      err,
    );
  }
}

/**
 * Converts a mod/addon File into an ExternalBlob with optional progress
 * reporting.  Validates the file size before converting.
 *
 * @param file       The browser File object to upload.
 * @param onProgress Optional callback (0–100).
 * @returns          A ready-to-use ExternalBlob.
 */
export async function uploadModBlob(
  file: File,
  onProgress?: ProgressCallback,
): Promise<ExternalBlob> {
  try {
    validateModFile(file);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let blob = ExternalBlob.fromBytes(bytes);
    if (onProgress) {
      blob = blob.withUploadProgress(onProgress);
    }
    return blob;
  } catch (err) {
    if (err instanceof BlobStorageError) throw err;
    throw new BlobStorageError(
      `Failed to prepare mod file "${file.name}" for upload.`,
      err,
    );
  }
}

// ── Batch screenshot upload ──────────────────────────────────────────────────

/**
 * Uploads multiple screenshot files, reporting aggregate progress across all
 * files.  Each file is validated as an image before upload.
 *
 * @param files      Array of browser File objects.
 * @param onProgress Optional callback (0–100) over the entire batch.
 * @returns          An array of ExternalBlob in the same order as the input.
 */
export async function uploadScreenshotBlobs(
  files: File[],
  onProgress?: ProgressCallback,
): Promise<ExternalBlob[]> {
  if (files.length === 0) return [];

  const blobs: ExternalBlob[] = [];
  const perFile = 100 / files.length;

  for (let i = 0; i < files.length; i++) {
    const fileOffset = i * perFile;

    const blob = await uploadImageBlob(
      files[i],
      MAX_SCREENSHOT_BYTES,
      onProgress
        ? (p) => onProgress(Math.min(100, fileOffset + (p / 100) * perFile))
        : undefined,
    );

    blobs.push(blob);
  }

  return blobs;
}

// ── Profile picture upload ────────────────────────────────────────────────────

/**
 * Converts a profile picture File into an ExternalBlob.
 * Validates that it is an image and within the size limit.
 *
 * @param file       The browser File object.
 * @param onProgress Optional callback (0–100).
 * @returns          A ready-to-use ExternalBlob.
 */
export async function uploadProfilePictureBlob(
  file: File,
  onProgress?: ProgressCallback,
): Promise<ExternalBlob> {
  return uploadImageBlob(file, MAX_PROFILE_PICTURE_BYTES, onProgress);
}

// ── URL helpers ───────────────────────────────────────────────────────────────

/**
 * Returns a direct HTTP URL for a stored ExternalBlob so it can be used in
 * an <img src="..."> or an <a href="..."> download link.
 *
 * Returns null if blob is undefined/null (safe for optional fields).
 */
export function getBlobUrl(
  blob: ExternalBlob | null | undefined,
): string | null {
  if (!blob) return null;
  try {
    return blob.getDirectURL();
  } catch {
    return null;
  }
}

/**
 * Resolves a display URL for a resource that may be stored either as a
 * blob (uploaded file) or as a plain URL string (external link).
 *
 * Priority: ExternalBlob > URL string > null
 */
export function resolveMediaUrl(
  blob: ExternalBlob | null | undefined,
  url: string | null | undefined,
): string | null {
  const blobUrl = getBlobUrl(blob);
  if (blobUrl) return blobUrl;
  if (url?.trim()) return url.trim();
  return null;
}

// ── Human-readable file size ──────────────────────────────────────────────────

/**
 * Formats a byte count as a human-readable string, e.g. "4.2 MB".
 */
export function formatFileSize(bytes: number | bigint): string {
  const n = typeof bytes === "bigint" ? Number(bytes) : bytes;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
