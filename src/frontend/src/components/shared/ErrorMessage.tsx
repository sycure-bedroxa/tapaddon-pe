import { AlertTriangle } from "lucide-react";

interface ErrorMessageProps {
  message?: string;
  className?: string;
}

export default function ErrorMessage({
  message = "Something went wrong. Please try again.",
  className = "",
}: ErrorMessageProps) {
  return (
    <div
      className={`flex items-center gap-3 p-4 rounded-lg ${className}`}
      style={{
        backgroundColor: "rgba(239,68,68,0.1)",
        border: "1px solid rgba(239,68,68,0.3)",
        color: "#F87171",
      }}
      role="alert"
    >
      <AlertTriangle className="w-5 h-5 shrink-0" />
      <p className="text-sm">{message}</p>
    </div>
  );
}
