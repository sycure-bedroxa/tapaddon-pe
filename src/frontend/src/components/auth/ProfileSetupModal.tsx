import { Info } from "lucide-react";
import type React from "react";
import { useState } from "react";
import {
  useCreateUserWithUsername,
  useRegisterAuthor,
} from "../../hooks/useQueries";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

interface ProfileSetupModalProps {
  open: boolean;
  onComplete: () => void;
}

export default function ProfileSetupModal({
  open,
  onComplete,
}: ProfileSetupModalProps) {
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");

  const createUserWithUsername = useCreateUserWithUsername();
  const registerAuthor = useRegisterAuthor();

  const validateUsername = (value: string): string => {
    if (value.length < 3) return "Username must be at least 3 characters";
    if (value.length > 20) return "Username must be at most 20 characters";
    if (!/^[a-zA-Z0-9_-]+$/.test(value)) {
      return "Only letters, numbers, underscores, and hyphens allowed";
    }
    return "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    const validationError = validateUsername(trimmed);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      // Atomically create the user profile with the chosen username in a single call.
      // This prevents the 'Profile Not Found' error that occurred when create and
      // set-username were separate sequential operations.
      await createUserWithUsername.mutateAsync(trimmed);

      // Also register/update the Author record so addons display the correct username.
      await registerAuthor.mutateAsync({ username: trimmed, bio: "" });

      onComplete();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to save profile";
      setError(message);
    }
  };

  const isLoading =
    createUserWithUsername.isPending || registerAuthor.isPending;

  return (
    <Dialog open={open}>
      <DialogContent
        className="sm:max-w-md"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            Welcome! Set Up Your Profile
          </DialogTitle>
          <DialogDescription>
            Choose a username to get started. You can change it later in your
            profile settings.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            Pick a unique username to represent you on the platform. You can
            update it anytime from your profile page.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              placeholder="e.g. CreeperSlayer99"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError("");
              }}
              maxLength={20}
              autoFocus
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <p className="text-xs text-muted-foreground">
              3–20 characters. Letters, numbers, underscores, and hyphens only.
            </p>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isLoading || !username.trim()}
          >
            {isLoading ? "Saving..." : "Continue"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
