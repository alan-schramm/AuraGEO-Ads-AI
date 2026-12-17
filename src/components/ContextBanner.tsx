import { ArrowUpRight, X } from "lucide-react";

interface ContextBannerProps {
  note: string;
  sourceLabel: string;
  onDismiss: () => void;
}

export function ContextBanner({
  note,
  sourceLabel,
  onDismiss,
}: ContextBannerProps) {
  return (
    <div className="rounded-xl border border-[#27272A] bg-[#121215] px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <ArrowUpRight className="h-4 w-4 text-[#818CF8] shrink-0" strokeWidth={1.75} />
        <div className="text-xs text-[#E4E4E7] min-w-0">
          <span className="font-semibold text-[#FAFAFA]">{sourceLabel}</span>
          <span className="mx-1.5 text-[#52525B]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#D4D4D8]">{note}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dispensar aviso de contexto"
        className="rounded-md p-1 text-[#71717A] hover:text-[#FAFAFA] hover:bg-[#18181B] transition-colors cursor-pointer shrink-0"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
