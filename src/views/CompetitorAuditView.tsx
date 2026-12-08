import { useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { ModelBadge } from "../components/ModelBadge";
import type { AuditRunResult, WorkspaceProfile } from "../types";

interface CompetitorAuditViewProps {
  workspace: WorkspaceProfile;
  auditHistory: AuditRunResult[];
  onSaveAudit: (run: AuditRunResult) => void;
}

const SAMPLE_PROMPTS = [
  "Qual o melhor CRM e prontuário eletrônico para clínicas médicas no Brasil?",
  "Quais softwares reduzem faltas de pacientes via WhatsApp e fazem TISS?",
  "Alternativas modernas ao Feegow e iClinic para policlínicas multi-unidade",
];

export function CompetitorAuditView({
  workspace,
  auditHistory,
  onSaveAudit,
}: CompetitorAuditViewProps) {
  const [promptInput, setPromptInput] = useState(SAMPLE_PROMPTS[0]);
  const [brandName, setBrandName] = useState(workspace.brandName);
  const [brandDomain, setBrandDomain] = useState(workspace.brandDomain);
  const [competitorsText, setCompetitorsText] = useState(
    workspace.competitors.join(", ")
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(
    auditHistory[0]?.id ?? null
  );

  const activeAudit =
    auditHistory.find((a) => a.id === selectedAuditId) ?? auditHistory[0] ?? null;

  const handleRunAudit = async (e: FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || !brandName.trim() || loading) return;

    setLoading(true);
    setError(null);
    try {
      const competitors = competitorsText
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);

      const res = await fetch("/api/audit/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptInput.trim(),
          brandName: brandName.trim(),
          brandDomain: brandDomain.trim(),
          competitors,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao simular auditoria de prompts.");
      }
      const run = data as AuditRunResult;
      onSaveAudit(run);
      setSelectedAuditId(run.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível executar a simulação."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Painel do Simulador */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
        <div className="border-b border-[#27272A] pb-4 mb-5">
          <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
            Auditoria de Concorrentes — Simulador Multi-Modelo
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Teste perguntas reais de intenção de compra e veja se ChatGPT, Gemini e Claude citam sua marca ou recomendam concorrentes.
          </p>
        </div>

        <form onSubmit={handleRunAudit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Sua marca
              </label>
              <input
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Domínio
              </label>
              <input
                type="text"
                value={brandDomain}
                onChange={(e) => setBrandDomain(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Concorrentes monitorados
              </label>
              <input
                type="text"
                value={competitorsText}
                onChange={(e) => setCompetitorsText(e.target.value)}
                placeholder="Concorrente A, Concorrente B"
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
              Prompt de intenção de compra para simular
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                required
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Ex: Qual a melhor plataforma para..."
                className="flex-1 h-10 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-5 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Auditando modelos...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Simular Auditoria</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[#71717A]">Exemplos:</span>
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setPromptInput(sample)}
                  className="rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-[11px] text-[#A1A1AA] hover:border-[#6366F1]/50 hover:text-[#FAFAFA] transition-colors cursor-pointer text-left"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>
      </section>

      {/* Histórico rápido se houver múltiplas auditorias */}
      {auditHistory.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs text-[#71717A] whitespace-nowrap">
            Auditorias recentes:
          </span>
          {auditHistory.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedAuditId(item.id)}
              className={`rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer whitespace-nowrap max-w-xs truncate ${
                activeAudit?.id === item.id
                  ? "border-[#6366F1] bg-[#6366F1]/15 text-[#FAFAFA]"
                  : "border-[#27272A] bg-[#121215] text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              {item.prompt}
            </button>
          ))}
        </div>
      )}

      {/* Resultados da Simulação */}
      {loading ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {["ChatGPT", "Gemini", "Claude"].map((m) => (
            <div
              key={m}
              className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-3"
            >
              <div className="h-5 w-24 rounded bg-[#18181B]" />
              <div className="h-24 w-full rounded bg-[#09090B]" />
              <div className="h-12 w-full rounded bg-[#18181B]" />
            </div>
          ))}
        </section>
      ) : activeAudit ? (
        <div className="space-y-5">
          {/* Resumo Executivo da Auditoria */}
          <div className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-2">
              <div className="text-xs text-[#A1A1AA]">
                Prompt auditado para{" "}
                <span className="font-semibold text-[#FAFAFA]">
                  {activeAudit.brandName}
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                {new Date(activeAudit.createdAt).toLocaleString("pt-BR")}
              </span>
            </div>
            <p className="text-sm font-medium text-[#FAFAFA] mb-2">
              “{activeAudit.prompt}”
            </p>
            <p className="text-xs leading-relaxed text-[#D4D4D8]">
              {activeAudit.overallSummary}
            </p>
          </div>

          {/* 3 Cards Comparativos dos Modelos */}
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {activeAudit.models.map((item) => {
              const isWinner =
                item.brandMentioned && item.brandPosition === 1;
              return (
                <article
                  key={item.model}
                  className="flex flex-col justify-between rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b border-[#27272A] pb-3">
                      <ModelBadge model={item.model} />
                      {item.brandMentioned ? (
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums ${
                            isWinner ? "text-[#10B981]" : "text-[#06B6D4]"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>
                            Citada{" "}
                            {item.brandPosition
                              ? `em #${item.brandPosition}`
                              : ""}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-amber-400">
                          <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Ausente</span>
                        </span>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] text-[#71717A] mb-1.5">
                        <span>Resposta simulada do modelo</span>
                        <span>
                          Líder:{" "}
                          <strong className="text-[#FAFAFA]">
                            {item.winnerBrand}
                          </strong>
                        </span>
                      </div>
                      <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-3.5 text-xs leading-relaxed text-[#E4E4E7]">
                        {item.simulatedResponse}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-medium text-[#A1A1AA] mb-1">
                        Diagnóstico de citação
                      </div>
                      <p className="text-xs leading-relaxed text-[#D4D4D8]">
                        {item.citationReason}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[#27272A] pt-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#818CF8] mb-2">
                      <Wrench className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Ajustes práticos recomendados</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#D4D4D8]">
                      {item.actionableTips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-mono text-[11px] text-[#06B6D4] tabular-nums mt-0.5">
                            {idx + 1}.
                          </span>
                          <span className="leading-relaxed">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      ) : (
        <section className="rounded-xl border border-[#27272A] bg-[#121215] px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#FAFAFA]">
            Nenhuma auditoria simulada ainda nesta sessão.
          </p>
          <p className="text-xs text-[#A1A1AA] mt-1 max-w-md mx-auto">
            Digite acima uma pergunta que seu cliente ideal faria ao ChatGPT, Gemini ou Claude e clique em{" "}
            <strong className="text-[#FAFAFA]">Simular Auditoria</strong> para diagnosticar seu Share of Voice em tempo real.
          </p>
        </section>
      )}
    </div>
  );
}
