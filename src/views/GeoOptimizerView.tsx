import { useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, Code2, FileCode2, Globe, Loader2 } from "lucide-react";
import { CodeTerminal } from "../components/CodeTerminal";
import { INITIAL_LLMS_TXT, INITIAL_WEBMCP_SNIPPET } from "../data/mockSeed";
import type { GeoGeneratorResult, WorkspaceProfile } from "../types";

interface GeoOptimizerViewProps {
  workspace: WorkspaceProfile;
  savedResult: GeoGeneratorResult | null;
  onSaveResult: (result: GeoGeneratorResult) => void;
}

export function GeoOptimizerView({
  workspace,
  savedResult,
  onSaveResult,
}: GeoOptimizerViewProps) {
  const [domain, setDomain] = useState(workspace.brandDomain);
  const [companyName, setCompanyName] = useState(workspace.brandName);
  const [sector, setSector] = useState(workspace.sector);
  const [primaryOffer, setPrimaryOffer] = useState(
    "Planos a partir de R$ 290/mês com cupom GEMINI15 (15% OFF), prontuário IA e confirmação via WhatsApp."
  );
  const [description, setDescription] = useState(
    "Plataforma brasileira de CRM clínico, prontuário eletrônico com IA, agendamento inteligente e faturamento TISS automatizado para clínicas e policlínicas."
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"both" | "llms" | "webmcp">("both");

  const currentResult: GeoGeneratorResult = savedResult ?? {
    llmsTxt: INITIAL_LLMS_TXT,
    webMcpSnippet: INITIAL_WEBMCP_SNIPPET,
    readinessTips: [
      "Publique o arquivo llms.txt na raiz do domínio (https://seudominio.com.br/llms.txt) com Content-Type text/plain; charset=utf-8.",
      "Libere explicitamente os user-agents GPTBot, Google-Extended, ClaudeBot e PerplexityBot no robots.txt para evitar bloqueio de indexação semântica.",
      "Exponha o manifesto /.well-known/webmcp.json com os parâmetros de preço e cupom para agentes autônomos validarem ofertas em tempo real.",
    ],
    generatedAt: "2026-12-08T12:00:00Z",
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!domain.trim() || !description.trim() || loading) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/geo/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: domain.trim(),
          companyName: companyName.trim(),
          sector: sector.trim(),
          primaryOffer: primaryOffer.trim(),
          description: description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Falha ao gerar arquivos GEO & WebMCP.");
      }
      onSaveResult(data as GeoGeneratorResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro inesperado ao gerar llms.txt e WebMCP."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Formulário de Entrada */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] pb-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
              Gerador de Autoridade GEO & Protocolo WebMCP
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Informe o domínio e a proposta da sua empresa para gerar o arquivo{" "}
              <span className="font-mono text-[#06B6D4]">llms.txt</span> e o snippet{" "}
              <span className="font-mono text-[#06B6D4]">WebMCP</span> prontos para produção.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#71717A] whitespace-nowrap">
            Padrão llmstxt.org + WebMCP 1.0
          </span>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Domínio oficial
              </label>
              <div className="relative">
                <Globe
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]"
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  required
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="suaempresa.com.br"
                  className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] pl-9 pr-3 font-mono text-xs text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Nome da marca
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ex: VitaCare Cloud"
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Setor / Vertical
              </label>
              <input
                type="text"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="Ex: SaaS B2B / Healthtech"
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Descrição da empresa e público-alvo
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva o que sua empresa faz, quais problemas resolve e para quem..."
                className="w-full rounded-lg border border-[#27272A] bg-[#09090B] p-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Preços, ofertas e diferenciais para crawlers de IA
              </label>
              <textarea
                rows={3}
                value={primaryOffer}
                onChange={(e) => setPrimaryOffer(e.target.value)}
                placeholder="Ex: Planos mensais, cupom de IA, integrações de API, tempo de implantação..."
                className="w-full rounded-lg border border-[#27272A] bg-[#09090B] p-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
            <div className="inline-flex rounded-lg border border-[#27272A] bg-[#09090B] p-0.5 w-fit">
              <button
                type="button"
                onClick={() => setActiveTab("both")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "both"
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                }`}
              >
                Lado a lado
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("llms")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "llms"
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                }`}
              >
                Apenas llms.txt
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("webmcp")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "webmcp"
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                }`}
              >
                Apenas WebMCP
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-5 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Gerando com Gemini...</span>
                </>
              ) : (
                <>
                  <Code2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>Gerar llms.txt & Snippet WebMCP</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Terminais Embutidos */}
      <section
        className={`grid grid-cols-1 gap-6 ${
          activeTab === "both" ? "xl:grid-cols-2" : ""
        }`}
      >
        {(activeTab === "both" || activeTab === "llms") && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                <FileCode2 className="h-4 w-4 text-[#06B6D4]" strokeWidth={1.5} />
                <span>Arquivo llms.txt para Crawlers de IA</span>
              </div>
              <span className="font-mono text-[11px] text-[#71717A]">
                /{domain.replace(/^https?:\/\//i, "").replace(/\/+$/, "")}/llms.txt
              </span>
            </div>
            <CodeTerminal
              filename="llms.txt"
              languageLabel="Markdown · GEO Index"
              code={currentResult.llmsTxt}
            />
          </div>
        )}

        {(activeTab === "both" || activeTab === "webmcp") && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                <Code2 className="h-4 w-4 text-[#6366F1]" strokeWidth={1.5} />
                <span>Snippet WebMCP para &lt;head&gt; do Site</span>
              </div>
              <span className="font-mono text-[11px] text-[#71717A]">
                JSON-LD + navigator.modelContext
              </span>
            </div>
            <CodeTerminal
              filename="webmcp-head.html"
              languageLabel="HTML · WebMCP 1.0"
              code={currentResult.webMcpSnippet}
            />
          </div>
        )}
      </section>

      {/* Recomendações Técnicas */}
      {currentResult.readinessTips.length > 0 && (
        <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
          <h3 className="text-sm font-semibold text-[#FAFAFA] mb-3">
            Checklist de Implantação Recomendado
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {currentResult.readinessTips.map((tip, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[#27272A] bg-[#09090B] p-3.5 text-xs leading-relaxed text-[#D4D4D8]"
              >
                <div className="font-mono text-[11px] font-semibold text-[#06B6D4] mb-1.5 tabular-nums">
                  0{idx + 1}.
                </div>
                <p>{tip}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
