import { CheckCircle2, Loader2 } from "lucide-react";

interface ProcessStepperProps {
  steps: string[];
  activeStep: number;
  compact?: boolean;
}

export function ProcessStepper({
  steps,
  activeStep,
  compact = false,
}: ProcessStepperProps) {
  return (
    <div
      className={`rounded-lg border border-[#27272A] bg-[#09090B] ${
        compact ? "px-3 py-2.5" : "px-4 py-3"
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {steps.map((label, idx) => {
          const isDone = idx < activeStep;
          const isCurrent = idx === activeStep;
          return (
            <div key={label} className="flex items-center gap-2 text-xs">
              {isDone ? (
                <CheckCircle2
                  className="h-3.5 w-3.5 text-[#10B981] shrink-0"
                  strokeWidth={1.75}
                />
              ) : isCurrent ? (
                <Loader2
                  className="h-3.5 w-3.5 text-[#818CF8] animate-spin shrink-0"
                  strokeWidth={1.75}
                />
              ) : (
                <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#3F3F46] font-mono text-[9px] text-[#71717A] tabular-nums shrink-0">
                  {idx + 1}
                </span>
              )}
              <span
                className={`whitespace-nowrap ${
                  isDone
                    ? "text-[#A1A1AA]"
                    : isCurrent
                    ? "font-medium text-[#FAFAFA]"
                    : "text-[#52525B]"
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
