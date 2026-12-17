import { Check } from "lucide-react";

interface CopyToastProps {
  message: string | null;
}

export function CopyToast({ message }: CopyToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-[#10B981]/40 bg-[#121215] px-3.5 py-2.5 text-xs font-medium text-[#FAFAFA]"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#10B981]/15 text-[#10B981]">
        <Check className="h-3.5 w-3.5" strokeWidth={2} />
      </span>
      <span>{message}</span>
    </div>
  );
}
