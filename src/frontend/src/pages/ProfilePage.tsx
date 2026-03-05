import { useNavigate } from "@tanstack/react-router";
import { AlertCircle, Camera, Loader2, Save, User } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Skeleton } from "../components/ui/skeleton";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useGetCallerUserProfile,
  useRegisterAuthor,
  useSaveCallerUserProfile,
  useUpdateProfilePicture,
} from "../hooks/useQueries";
import {
  BlobStorageError,
  uploadProfilePictureBlob,
} from "../utils/BlobStorageService";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { actor, isFetching: actorFetching } = useActor();
  const actorReady = !!actor && !actorFetching;
  const { data: profile, isLoading } = useGetCallerUserProfile();
  const saveProfile = useSaveCallerUserProfile();
  const updatePicture = useUpdateProfilePicture();
  const registerAuthor = useRegisterAuthor();

  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!identity) {
      navigate({ to: "/" });
    }
  }, [identity, navigate]);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username || "");
      setBio(profile.bio || "");
    }
  }, [profile]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    try {
      const blob = await uploadProfilePictureBlob(file, (pct) => {
        setUploadProgress(pct);
      });
      await updatePicture.mutateAsync(blob);
      setUploadProgress(null);
    } catch (err) {
      setUploadProgress(null);
      if (err instanceof BlobStorageError) {
        setError(err.message);
      }
    }
  };

  const validateUsername = (value: string): string => {
    if (value.length < 3) return "Username must be at least 3 characters";
    if (value.length > 20) return "Username must be at most 20 characters";
    if (!/^[a-zA-Z0-9_-]+$/.test(value)) {
      return "Only letters, numbers, underscores, and hyphens allowed";
    }
    return "";
  };

  const handleSave = async () => {
    const trimmed = username.trim();
    const validationError = validateUsername(trimmed);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");

    try {
      await saveProfile.mutateAsync({
        username: trimmed,
        bio: bio.trim(),
        avatarUrl: profile?.avatarUrl || "",
        profilePicture: profile?.profilePicture,
      });

      // Also update the Author record so mods show the correct username
      await registerAuthor.mutateAsync({ username: trimmed, bio: bio.trim() });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to save profile";
      setError(message);
    }
  };

  const principal = identity?.getPrincipal().toString() ?? "";
  const shortPrincipal = principal ? `${principal.slice(0, 8)}...` : "";

  const avatarUrl = profile?.profilePicture
    ? profile.profilePicture.getDirectURL()
    : null;

  const isSaving =
    saveProfile.isPending || registerAuthor.isPending || !actorReady;

  if (!identity) return null;

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="mb-8 text-3xl font-bold text-foreground">
          Your Profile
        </h1>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-24 rounded-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Avatar */}
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-muted">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-10 w-10 text-muted-foreground" />
                  )}
                </div>
                <label
                  htmlFor="avatar-upload"
                  className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-opacity hover:opacity-90"
                >
                  <Camera className="h-4 w-4" />
                </label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  {profile?.username || "No username set"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {shortPrincipal}
                </p>
                {uploadProgress !== null && (
                  <p className="text-sm text-primary">
                    Uploading... {uploadProgress}%
                  </p>
                )}
              </div>
            </div>

            {/* Username */}
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError("");
                }}
                maxLength={20}
                placeholder="Your username"
              />
              <p className="text-xs text-muted-foreground">
                3–20 characters. Letters, numbers, underscores, and hyphens
                only.
              </p>
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Input
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us about yourself"
                maxLength={200}
              />
            </div>

            {/* Account Info */}
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <p className="text-sm font-medium text-foreground">
                Account Info
              </p>
              <p className="mt-1 break-all text-xs text-muted-foreground">
                Principal: {principal}
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {saveSuccess && (
              <div className="rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm text-primary">
                Profile saved successfully!
              </div>
            )}

            {!actorReady && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" />
                Connecting to backend, please wait...
              </p>
            )}
            <Button onClick={handleSave} disabled={isSaving} className="w-full">
              <Save className="mr-2 h-4 w-4" />
              {!actorReady
                ? "Connecting..."
                : saveProfile.isPending || registerAuthor.isPending
                  ? "Saving..."
                  : "Save Profile"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
