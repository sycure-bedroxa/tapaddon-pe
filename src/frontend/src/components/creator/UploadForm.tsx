import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertCircle,
  Check,
  Loader2,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import { type Addon, DownloadType } from "../../backend";
import { useActor } from "../../hooks/useActor";
import {
  useAddVersion,
  usePublishAddon,
  useSubmitAddon,
  useUpdateAddon,
} from "../../hooks/useQueries";
import { MINECRAFT_VERSIONS } from "../../lib/minecraftVersions";
import {
  BlobStorageError,
  MAX_SCREENSHOT_BYTES,
  MAX_THUMBNAIL_BYTES,
  uploadImageBlob,
  uploadModBlob,
  uploadScreenshotBlobs,
} from "../../utils/BlobStorageService";

const CATEGORIES = ["Addons", "Texture Pack", "Shader", "Map", "Scripts"];

interface UploadFormProps {
  editingAddon?: Addon;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function UploadForm({
  editingAddon,
  onSuccess,
  onCancel,
}: UploadFormProps) {
  const isEditMode = !!editingAddon;
  const { actor, isFetching: actorFetching } = useActor();
  const actorReady = !!actor && !actorFetching;

  const [step, setStep] = useState<"metadata" | "files" | "preview">(
    "metadata",
  );
  const [title, setTitle] = useState(editingAddon?.title ?? "");
  const [description, setDescription] = useState(
    editingAddon?.description ?? "",
  );
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    editingAddon?.categories ?? [],
  );
  const [tags, setTags] = useState<string[]>(editingAddon?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [downloadType, setDownloadType] = useState<DownloadType>(
    editingAddon?.downloadType ?? DownloadType.directFile,
  );
  const [downloadLink, setDownloadLink] = useState(
    editingAddon?.downloadLink ?? "",
  );
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState(
    editingAddon?.thumbnailUrl ?? "",
  );
  const [screenshotFiles, setScreenshotFiles] = useState<File[]>([]);
  const [modFile, setModFile] = useState<File | null>(null);
  const [versionString, setVersionString] = useState("");
  const [changelog, setChangelog] = useState("");
  const [selectedMcVersions, setSelectedMcVersions] = useState<string[]>([]);
  const [mcVersionSearch, setMcVersionSearch] = useState("");
  const [mcVersionOpen, setMcVersionOpen] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const modFileInputRef = useRef<HTMLInputElement>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );

  const submitAddon = useSubmitAddon();
  const updateAddon = useUpdateAddon();
  const publishAddon = usePublishAddon();
  const addVersion = useAddVersion();

  // Clean up interval on unmount
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  const clampProgress = (value: number) =>
    Math.min(100, Math.max(0, Math.round(value)));

  /**
   * Smoothly animate progress from current value toward a target value.
   * Uses setInterval to increment gradually.
   */
  const animateProgressTo = (
    target: number,
    durationMs: number,
  ): Promise<void> => {
    return new Promise((resolve) => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      const clampedTarget = clampProgress(target);
      const steps = Math.max(1, Math.round(durationMs / 50));
      let currentStep = 0;

      setUploadProgress((prev) => {
        const start = prev;
        progressIntervalRef.current = setInterval(() => {
          currentStep++;
          const fraction = currentStep / steps;
          const next = clampProgress(
            start + (clampedTarget - start) * fraction,
          );
          setUploadProgress(next);
          if (currentStep >= steps) {
            clearInterval(progressIntervalRef.current!);
            progressIntervalRef.current = null;
            setUploadProgress(clampedTarget);
            resolve();
          }
        }, 50);
        return prev;
      });
    });
  };

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const addTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
    }
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const toggleMcVersion = (version: string) => {
    setSelectedMcVersions((prev) =>
      prev.includes(version)
        ? prev.filter((v) => v !== version)
        : [...prev, version],
    );
  };

  const filteredMcVersions = MINECRAFT_VERSIONS.filter((v) =>
    v.toLowerCase().includes(mcVersionSearch.toLowerCase()),
  );

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setThumbnailFile(file);
  };

  const handleScreenshotsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    setScreenshotFiles((prev) => [...prev, ...files]);
  };

  const handleModFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setModFile(file);
  };

  const removeScreenshot = (index: number) => {
    setScreenshotFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    setError(null);
    setIsUploading(true);
    setUploadProgress(0);
    setUploadStage("Preparing...");

    try {
      // ── Step 1: Upload thumbnail via BlobStorageService (0% → 20%) ───────
      let thumbnailBlob: import("../../backend").ExternalBlob | null = null;
      let finalThumbnailUrl: string | null = thumbnailUrl || null;

      if (thumbnailFile) {
        setUploadStage("Uploading thumbnail...");
        thumbnailBlob = await uploadImageBlob(
          thumbnailFile,
          MAX_THUMBNAIL_BYTES,
          (p) => setUploadProgress(clampProgress(p * 0.2)),
        );
        finalThumbnailUrl = null;
      } else if (editingAddon?.thumbnail) {
        thumbnailBlob = editingAddon.thumbnail;
      }

      await animateProgressTo(20, 300);

      // ── Step 2: Upload screenshots via BlobStorageService (20% → 40%) ────
      let finalScreenshots: import("../../backend").ExternalBlob[];
      if (screenshotFiles.length > 0) {
        setUploadStage("Uploading screenshots...");
        finalScreenshots = await uploadScreenshotBlobs(screenshotFiles, (p) =>
          setUploadProgress(clampProgress(20 + (p / 100) * 20)),
        );
      } else {
        finalScreenshots = isEditMode ? editingAddon.screenshots : [];
      }

      await animateProgressTo(40, 300);

      // ── Step 3: Upload mod file via BlobStorageService (40% → 70%) ───────
      let directDownloadRef: import("../../backend").ExternalBlob | null = null;

      if (downloadType === DownloadType.directFile && modFile) {
        setUploadStage("Uploading mod file...");
        directDownloadRef = await uploadModBlob(modFile, (p) =>
          setUploadProgress(clampProgress(40 + (p / 100) * 30)),
        );
      } else if (isEditMode && editingAddon.directDownloadRef) {
        directDownloadRef = editingAddon.directDownloadRef;
      }

      await animateProgressTo(70, 300);

      // ── Step 4: Submit/update addon metadata (70% → 85%) ─────────────────
      setUploadStage(isEditMode ? "Updating addon..." : "Submitting addon...");

      if (isEditMode) {
        await updateAddon.mutateAsync({
          id: editingAddon.id,
          title,
          description,
          categories: selectedCategories,
          tags,
          downloadType,
          downloadLink:
            downloadType === DownloadType.externalLink
              ? downloadLink || null
              : null,
          directDownloadRef,
          thumbnail: thumbnailBlob,
          thumbnailUrl: finalThumbnailUrl,
          screenshots: finalScreenshots,
        });

        await animateProgressTo(85, 400);

        // If a new mod file was provided for version tracking, add a version entry
        if (modFile && versionString) {
          setUploadStage("Adding version...");
          const fileUrl = directDownloadRef
            ? directDownloadRef.getDirectURL()
            : "";
          const mcVersionStr = selectedMcVersions.join(", ");

          await addVersion.mutateAsync({
            addonId: editingAddon.id,
            versionString,
            fileUrl,
            fileSize: BigInt(modFile.size),
            mcVersion: mcVersionStr,
            changelog,
          });
        }
      } else {
        // Create new addon
        const addonId = await submitAddon.mutateAsync({
          title,
          description,
          categories: selectedCategories,
          tags,
          downloadType,
          downloadLink:
            downloadType === DownloadType.externalLink
              ? downloadLink || null
              : null,
          directDownloadRef,
          thumbnail: thumbnailBlob,
          thumbnailUrl: finalThumbnailUrl,
          screenshots: finalScreenshots,
        });

        await animateProgressTo(85, 400);

        // Add version entry if version string provided (for tracking purposes)
        if (versionString) {
          setUploadStage("Adding version info...");
          const fileUrl = directDownloadRef
            ? directDownloadRef.getDirectURL()
            : downloadLink || "";
          const mcVersionStr = selectedMcVersions.join(", ");

          await addVersion.mutateAsync({
            addonId,
            versionString,
            fileUrl,
            fileSize: modFile ? BigInt(modFile.size) : BigInt(0),
            mcVersion: mcVersionStr,
            changelog,
          });
        }

        await animateProgressTo(92, 300);

        // Publish the addon
        setUploadStage("Publishing...");
        await publishAddon.mutateAsync(addonId);
      }

      // ── Step 5: Done (→ 100%) ─────────────────────────────────────────────
      setUploadStage("Complete!");
      await animateProgressTo(100, 400);

      setSuccess(true);
      onSuccess?.();
    } catch (err: any) {
      if (err instanceof BlobStorageError) {
        setError(err.message);
      } else {
        setError(err?.message ?? "An error occurred during upload.");
      }
    } finally {
      setIsUploading(false);
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    }
  };

  if (success) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-xl font-bold text-foreground mb-2">
          {isEditMode ? "Project Updated!" : "Addon Submitted!"}
        </h3>
        <p className="text-muted-foreground mb-6">
          {isEditMode
            ? modFile
              ? "Your metadata has been saved. The new file is pending moderation review."
              : "Your project has been updated successfully."
            : "Your addon has been submitted for moderation review."}
        </p>
        <Button
          onClick={() => {
            setSuccess(false);
            if (!isEditMode) {
              setTitle("");
              setDescription("");
              setSelectedCategories([]);
              setTags([]);
              setDownloadLink("");
              setThumbnailFile(null);
              setThumbnailUrl("");
              setScreenshotFiles([]);
              setModFile(null);
              setVersionString("");
              setChangelog("");
              setSelectedMcVersions([]);
              setStep("metadata");
            }
          }}
        >
          {isEditMode ? "Back to Dashboard" : "Upload Another"}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-6">
        {(["metadata", "files", "preview"] as const).map((s, i) => (
          <React.Fragment key={s}>
            <button
              type="button"
              onClick={() => setStep(s)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                step === s
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-current/20 flex items-center justify-center text-xs">
                {i + 1}
              </span>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
            {i < 2 && <div className="flex-1 h-px bg-border" />}
          </React.Fragment>
        ))}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Upload progress */}
      {isUploading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{uploadStage}</span>
            <span className="text-foreground font-medium">
              {uploadProgress}%
            </span>
          </div>
          <Progress value={uploadProgress} className="h-2" />
        </div>
      )}

      {/* Metadata Step */}
      {step === "metadata" && (
        <div className="space-y-5">
          <div>
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="My Awesome Addon"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="description">Description *</Label>
            <p className="text-xs text-muted-foreground mb-1">
              Supports Markdown: **bold**, *italic*, # Heading, - list, `code`,
              etc.
            </p>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your addon..."
              rows={6}
              className="mt-1 font-mono text-sm"
            />
          </div>

          <div>
            <Label>Categories</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                    selectedCategories.includes(cat)
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-transparent text-muted-foreground border-border hover:border-primary/50"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label>Tags</Label>
            <div className="flex gap-2 mt-1">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Add a tag..."
              />
              <Button variant="outline" onClick={addTag} type="button">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)}>
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div>
            <Label>Download Type</Label>
            <div className="flex gap-3 mt-2">
              <button
                type="button"
                onClick={() => setDownloadType(DownloadType.directFile)}
                className={`flex-1 py-2 px-4 rounded-lg border text-sm font-medium transition-colors ${
                  downloadType === DownloadType.directFile
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-border text-muted-foreground hover:border-primary/50"
                }`}
              >
                Direct File
              </button>
              <button
                type="button"
                onClick={() => setDownloadType(DownloadType.externalLink)}
                className={`flex-1 py-2 px-4 rounded-lg border text-sm font-medium transition-colors ${
                  downloadType === DownloadType.externalLink
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-border text-muted-foreground hover:border-primary/50"
                }`}
              >
                External Link
              </button>
            </div>
            {downloadType === DownloadType.externalLink && (
              <Input
                value={downloadLink}
                onChange={(e) => setDownloadLink(e.target.value)}
                placeholder="https://example.com/download"
                className="mt-2"
              />
            )}
          </div>

          <div className="flex justify-end">
            <div className="flex gap-2">
              {onCancel && (
                <Button variant="outline" onClick={onCancel}>
                  Cancel
                </Button>
              )}
              <Button
                onClick={() => setStep("files")}
                disabled={!title || !description}
              >
                Next: Files
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Files Step */}
      {step === "files" && (
        <div className="space-y-5">
          {/* Thumbnail */}
          <div>
            <Label>Thumbnail</Label>
            <div className="mt-2 space-y-2">
              <button
                type="button"
                onClick={() => thumbnailInputRef.current?.click()}
                aria-label="Upload thumbnail"
                className="w-full border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
              >
                {thumbnailFile ? (
                  <div className="flex items-center justify-center gap-2 text-sm text-foreground">
                    <Check className="w-4 h-4 text-primary" />
                    {thumbnailFile.name}
                  </div>
                ) : isEditMode &&
                  (editingAddon.thumbnail || editingAddon.thumbnailUrl) ? (
                  <div className="text-sm text-muted-foreground">
                    <p className="text-primary mb-1">Current thumbnail set</p>
                    <p>Click to replace</p>
                  </div>
                ) : (
                  <div className="text-muted-foreground">
                    <Upload className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Click to upload thumbnail</p>
                    <p className="text-xs mt-1">PNG, JPG up to 5MB</p>
                  </div>
                )}
              </button>
              <input
                ref={thumbnailInputRef}
                type="file"
                accept="image/*"
                onChange={handleThumbnailChange}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground">
                  or use URL
                </span>
                <div className="flex-1 h-px bg-border" />
              </div>
              <Input
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="https://example.com/thumbnail.png"
              />
              {thumbnailUrl && !thumbnailFile && (
                <div className="mt-2">
                  <p className="text-xs text-muted-foreground mb-1">
                    URL Preview:
                  </p>
                  <div className="relative aspect-video w-full max-w-xs rounded-md overflow-hidden bg-muted border border-border">
                    <img
                      src={thumbnailUrl}
                      alt="Thumbnail preview"
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      crossOrigin="anonymous"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        if (img.crossOrigin) {
                          img.removeAttribute("crossorigin");
                          img.src = thumbnailUrl;
                        } else {
                          img.style.display = "none";
                          const parent = img.parentElement;
                          if (parent && !parent.querySelector(".url-error")) {
                            const err = document.createElement("div");
                            err.className =
                              "url-error absolute inset-0 flex items-center justify-center text-xs text-destructive text-center p-2";
                            err.textContent =
                              "Could not load image. Make sure the URL is a direct image link.";
                            parent.appendChild(err);
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Screenshots */}
          <div>
            <Label>Screenshots</Label>
            <button
              type="button"
              onClick={() => screenshotInputRef.current?.click()}
              aria-label="Upload screenshots"
              className="mt-2 w-full border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
            >
              <Upload className="w-8 h-8 mx-auto mb-2 opacity-50 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Click to add screenshots
              </p>
            </button>
            <input
              ref={screenshotInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleScreenshotsChange}
              className="hidden"
            />
            {screenshotFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {screenshotFiles.map((file, i) => (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: screenshot list index is stable per session
                    key={i}
                    className="flex items-center gap-1 bg-muted px-2 py-1 rounded text-xs"
                  >
                    <span className="truncate max-w-[120px]">{file.name}</span>
                    <button type="button" onClick={() => removeScreenshot(i)}>
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mod File — shown for directFile type */}
          {downloadType === DownloadType.directFile && (
            <div>
              <Label>
                Mod File{" "}
                {isEditMode ? (
                  <span className="text-muted-foreground font-normal text-xs">
                    (optional — upload to replace current file)
                  </span>
                ) : (
                  <span className="text-muted-foreground font-normal text-xs">
                    *
                  </span>
                )}
              </Label>
              {isEditMode && editingAddon.directDownloadRef && !modFile && (
                <Alert className="mt-2 mb-2 border-amber-500/30 bg-amber-500/10">
                  <AlertCircle className="h-4 w-4 text-amber-400" />
                  <AlertDescription className="text-amber-300 text-xs">
                    A file is already uploaded. Upload a new file to replace it
                    (this will trigger moderation review).
                  </AlertDescription>
                </Alert>
              )}
              <button
                type="button"
                onClick={() => modFileInputRef.current?.click()}
                aria-label="Upload mod file"
                className="mt-2 w-full border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
              >
                {modFile ? (
                  <div className="flex items-center justify-center gap-2 text-sm text-foreground">
                    <Check className="w-4 h-4 text-primary" />
                    {modFile.name}{" "}
                    <span className="text-muted-foreground text-xs">
                      ({(modFile.size / 1024 / 1024).toFixed(2)} MB)
                    </span>
                  </div>
                ) : (
                  <div className="text-muted-foreground">
                    <Upload className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Click to upload mod file</p>
                    <p className="text-xs mt-1">Any file type accepted</p>
                  </div>
                )}
              </button>
              <input
                ref={modFileInputRef}
                type="file"
                onChange={handleModFileChange}
                className="hidden"
              />
            </div>
          )}

          {/* Version info */}
          <div>
            <Label htmlFor="version">Version String</Label>
            <Input
              id="version"
              value={versionString}
              onChange={(e) => setVersionString(e.target.value)}
              placeholder="1.0.0"
              className="mt-1"
            />
          </div>

          {/* Minecraft Version Multi-select */}
          <div>
            <Label>Minecraft Version(s)</Label>
            <div className="relative mt-1">
              <button
                type="button"
                onClick={() => setMcVersionOpen((o) => !o)}
                className="w-full flex items-center justify-between px-3 py-2 border border-border rounded-md bg-background text-sm hover:border-primary/50 transition-colors"
              >
                <span className="text-muted-foreground">
                  {selectedMcVersions.length === 0
                    ? "Select versions..."
                    : `${selectedMcVersions.length} version(s) selected`}
                </span>
                {mcVersionOpen ? (
                  <X className="w-4 h-4 text-muted-foreground" />
                ) : (
                  <Search className="w-4 h-4 text-muted-foreground" />
                )}
              </button>

              {mcVersionOpen && (
                <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-md shadow-lg">
                  <div className="p-2 border-b border-border">
                    <Input
                      value={mcVersionSearch}
                      onChange={(e) => setMcVersionSearch(e.target.value)}
                      placeholder="Search versions..."
                      className="h-8 text-sm"
                      autoFocus
                    />
                  </div>
                  <ScrollArea className="h-48">
                    <div className="p-1">
                      {filteredMcVersions.map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => toggleMcVersion(v)}
                          className={`w-full flex items-center gap-2 px-3 py-1.5 rounded text-sm hover:bg-accent transition-colors ${
                            selectedMcVersions.includes(v)
                              ? "text-primary"
                              : "text-foreground"
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded border flex items-center justify-center ${
                              selectedMcVersions.includes(v)
                                ? "bg-primary border-primary"
                                : "border-border"
                            }`}
                          >
                            {selectedMcVersions.includes(v) && (
                              <Check className="w-3 h-3 text-primary-foreground" />
                            )}
                          </div>
                          {v}
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
            </div>
            {selectedMcVersions.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {selectedMcVersions.map((v) => (
                  <Badge key={v} variant="secondary" className="gap-1 text-xs">
                    {v}
                    <button type="button" onClick={() => toggleMcVersion(v)}>
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Changelog */}
          <div>
            <Label htmlFor="changelog">Changelog</Label>
            <Textarea
              id="changelog"
              value={changelog}
              onChange={(e) => setChangelog(e.target.value)}
              placeholder="What's new in this version..."
              rows={3}
              className="mt-1"
            />
          </div>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep("metadata")}>
              Back
            </Button>
            <div className="flex gap-2">
              {onCancel && (
                <Button variant="outline" onClick={onCancel}>
                  Cancel
                </Button>
              )}
              <Button onClick={() => setStep("preview")}>Next: Preview</Button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Step */}
      {step === "preview" && (
        <div className="space-y-5">
          <div className="bg-muted/30 rounded-lg p-4 space-y-3">
            <h3 className="font-semibold text-foreground text-lg">
              {title || "Untitled"}
            </h3>
            <p className="text-sm text-muted-foreground line-clamp-3">
              {description || "No description provided."}
            </p>

            {selectedCategories.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {selectedCategories.map((cat) => (
                  <Badge key={cat} variant="outline" className="text-xs">
                    {cat}
                  </Badge>
                ))}
              </div>
            )}

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}

            <div className="text-xs text-muted-foreground space-y-1">
              <p>
                <span className="font-medium">Download type:</span>{" "}
                {downloadType === DownloadType.directFile
                  ? "Direct File"
                  : "External Link"}
              </p>
              {downloadType === DownloadType.externalLink && downloadLink && (
                <p>
                  <span className="font-medium">Link:</span> {downloadLink}
                </p>
              )}
              {downloadType === DownloadType.directFile && modFile && (
                <p>
                  <span className="font-medium">File:</span> {modFile.name} (
                  {(modFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
              {downloadType === DownloadType.directFile &&
                !modFile &&
                isEditMode &&
                editingAddon.directDownloadRef && (
                  <p>
                    <span className="font-medium">File:</span> Existing file (no
                    replacement)
                  </p>
                )}
              {versionString && (
                <p>
                  <span className="font-medium">Version:</span> {versionString}
                </p>
              )}
              {selectedMcVersions.length > 0 && (
                <p>
                  <span className="font-medium">MC Versions:</span>{" "}
                  {selectedMcVersions.join(", ")}
                </p>
              )}
              {thumbnailFile && (
                <p>
                  <span className="font-medium">Thumbnail:</span>{" "}
                  {thumbnailFile.name}
                </p>
              )}
              {thumbnailUrl && !thumbnailFile && (
                <p>
                  <span className="font-medium">Thumbnail URL:</span>{" "}
                  {thumbnailUrl}
                </p>
              )}
              {screenshotFiles.length > 0 && (
                <p>
                  <span className="font-medium">Screenshots:</span>{" "}
                  {screenshotFiles.length} file(s)
                </p>
              )}
            </div>
          </div>

          {/* Validation warnings */}
          {downloadType === DownloadType.directFile &&
            !modFile &&
            !isEditMode && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Please upload a mod file before submitting.
                </AlertDescription>
              </Alert>
            )}
          {downloadType === DownloadType.externalLink && !downloadLink && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Please provide a download link before submitting.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep("files")}>
              Back
            </Button>
            <div className="flex gap-2">
              {onCancel && (
                <Button variant="outline" onClick={onCancel}>
                  Cancel
                </Button>
              )}
              {!actorReady && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Connecting to backend...
                </p>
              )}
              <Button
                onClick={handleSubmit}
                disabled={
                  isUploading ||
                  !actorReady ||
                  !title ||
                  !description ||
                  (downloadType === DownloadType.directFile &&
                    !modFile &&
                    !isEditMode) ||
                  (downloadType === DownloadType.externalLink && !downloadLink)
                }
              >
                {isUploading
                  ? `Uploading... ${uploadProgress}%`
                  : !actorReady
                    ? "Connecting..."
                    : isEditMode
                      ? "Save Changes"
                      : "Submit Addon"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
