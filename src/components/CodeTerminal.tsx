import { useState } from "react";
import { Check, Copy, Download, Terminal } from "lucide-react";

interface CodeTerminalProps {
  filename: string;
  languageLabel: string;
  code: string;
  maxHeightClass?: string;
  mimeType?: string;
  onCopy?: (label: string) => void;
  onDownload?: (label: string) => void;
}

export function CodeTerminal({
  filename,
  languageLabel,
  code,
  maxHeightClass = "max-h-[420px]",
  mimeType = "text/plain;charset=utf-8",
  onCopy,
  onDownload,
}: CodeTerminalProps) {
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const lines = code.split("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    onCopy?.(`Código ${filename} copiado`);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloaded(true);
    onDownload?.(`Arquivo ${filename} baixado`);
    setTimeout(() => setDownloaded(false), 1800);
  };

  return (
    <div className="rounded-xl border border-[#27272A] bg-[#09090B] overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[#27272A] bg-[#121215] px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Terminal className="h-3.5 w-3.5 text-[#06B6D4] shrink-0" strokeWidth={1.5} />
          <span className="font-mono text-xs font-medium text-[#FAFAFA] truncate">
            {filename}
          </span>
          <span className="text-xs text-[#52525B] hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-[11px] text-[#A1A1AA] whitespace-nowrap hidden sm:inline">
            {languageLabel}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-xs font-medium text-[#FAFAFA] hover:border-[#3F3F46] hover:bg-[#27272A]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {downloaded ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
                <span className="text-[#10B981]">Baixado</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5 text-[#A1A1AA]" strokeWidth={1.5} />
                <span>Baixar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-xs font-medium text-[#FAFAFA] hover:border-[#3F3F46] hover:bg-[#27272A]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
                <span className="text-[#10B981]">Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#A1A1AA]" strokeWidth={1.5} />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className={`overflow-auto ${maxHeightClass} p-3 font-mono text-xs leading-relaxed`}>
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="hover:bg-[#18181B]/60">
                <td className="select-none pr-4 text-right text-[#52525B] tabular-nums align-top w-9">
                  {idx + 1}
                </td>
                <td className="text-[#E4E4E7] whitespace-pre-wrap break-all">
                  {line || " "}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
