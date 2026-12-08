import type { AIModelKey } from "../types";

interface ModelVisualConfig {
  label: string;
  accentHex: string;
  borderClass: string;
  textClass: string;
  markBgClass: string;
}

export const AI_MODEL_CONFIG: Record<AIModelKey, ModelVisualConfig> = {
  ChatGPT: {
    label: "ChatGPT",
    accentHex: "#10B981",
    borderClass: "border-[#10B981]/30",
    textClass: "text-[#10B981]",
    markBgClass: "bg-[#10B981]",
  },
  Gemini: {
    label: "Gemini",
    accentHex: "#6366F1",
    borderClass: "border-[#6366F1]/35",
    textClass: "text-[#818CF8]",
    markBgClass: "bg-[#6366F1]",
  },
  Claude: {
    label: "Claude",
    accentHex: "#F59E0B",
    borderClass: "border-[#F59E0B]/30",
    textClass: "text-[#FBBF24]",
    markBgClass: "bg-[#F59E0B]",
  },
  Perplexity: {
    label: "Perplexity",
    accentHex: "#06B6D4",
    borderClass: "border-[#06B6D4]/30",
    textClass: "text-[#22D3EE]",
    markBgClass: "bg-[#06B6D4]",
  },
  Grok: {
    label: "Grok",
    accentHex: "#E4E4E7",
    borderClass: "border-[#3F3F46]",
    textClass: "text-[#E4E4E7]",
    markBgClass: "bg-[#E4E4E7]",
  },
};

interface ModelBadgeProps {
  model: AIModelKey;
  compact?: boolean;
}

export function ModelBadge({ model, compact = false }: ModelBadgeProps) {
  const cfg = AI_MODEL_CONFIG[model];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border bg-[#18181B] font-medium whitespace-nowrap shrink-0 ${cfg.borderClass} ${
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs"
      } text-[#FAFAFA]`}
    >
      <span
        className={`inline-block h-1.5 w-1.5 rounded-[2px] ${cfg.markBgClass}`}
        aria-hidden="true"
      />
      <span>{cfg.label}</span>
    </span>
  );
}
