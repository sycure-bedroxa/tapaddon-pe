import { LogIn, ShieldOff } from "lucide-react";
import React from "react";
import LoginButton from "./LoginButton";

interface AccessDeniedScreenProps {
  message?: string;
}

export default function AccessDeniedScreen({
  message = "You need to be logged in to access this page.",
}: AccessDeniedScreenProps) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 text-center px-4">
      <div className="w-20 h-20 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center">
        <ShieldOff className="w-10 h-10 text-brand-muted" />
      </div>
      <div>
        <h2 className="headline text-3xl text-brand-text mb-2">
          Access Denied
        </h2>
        <p className="text-brand-muted max-w-sm">{message}</p>
      </div>
      <LoginButton />
    </div>
  );
}
