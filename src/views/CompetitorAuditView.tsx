import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Link2,
  Loader2,
  Play,
  ShieldAlert,
  Tag,
  Wrench,
} from "lucide-react";
import { ContextBanner } from "../components/ContextBanner";
import { ModelBadge } from "../components/ModelBadge";
import { ProcessStepper } from "../components/ProcessStepper";
import type {
  AuditModelResult,
  AuditRunResult,
  Campaign,
  CrossScreenContext,
  WorkspaceProfile,
} from "../types";

interface CompetitorAuditViewProps {
  workspace: WorkspaceProfile;
  campaigns: Campaign[];
  auditHistory: AuditRunResult[];
  incomingContext: CrossScreenContext | null;
  onClearContext: () => void;
  onNavigateWithContext: (
    target: "campaigns" | "geo",
    ctx: CrossScreenContext
  ) => void;
  onSaveAudit: (run: AuditRunResult) => void;
  onNotifyCopy: (message: string) => void;
}

const SAMPLE_PROMPTS = [
  "Qual o melhor CRM e prontuário eletrônico para clínicas médicas no Brasil?",
  "Quais softwares reduzem faltas de pacientes via WhatsApp e fazem TISS?",
  "Alternativas modernas ao Feegow e iClinic para policlínicas multi-unidade",
];

const AUDIT_STEPS = [
  "Mapeando intenção de compra",
  "Consultando respostas em ChatGPT, Gemini e Claude",
  "Separando citação orgânica vs oferta MCP e link UTM",
];

export function CompetitorAuditView({
  workspace,
  campaigns,
  auditHistory,
  incomingContext,
  onClearContext,
  onNavigateWithContext,
  onSaveAudit,
  onNotifyCopy,
}: CompetitorAuditViewProps) {
  const [promptInput, setPromptInput] = useState(SAMPLE_PROMPTS[0]);
  const [brandName, setBrandName] = useState(workspace.brandName);
  const [brandDomain, setBrandDomain] = useState(workspace.brandDomain);
  const [competitorsText, setCompetitorsText] = useState(
    workspace.competitors.join(", ")
  );

  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(
    auditHistory[0]?.id ?? null
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setBrandName(workspace.brandName);
    setBrandDomain(workspace.brandDomain);
    setCompetitorsText(workspace.competitors.join(", "));
    setSelectedAuditId(auditHistory[0]?.id ?? null);
  }, [workspace.id, workspace.brandName, workspace.brandDomain, workspace.competitors, auditHistory]);

  useEffect(() => {
    if (!incomingContext?.auditDraft) return;
    if (incomingContext.auditDraft.prompt) {
      setPromptInput(incomingContext.auditDraft.prompt);
    }
    if (incomingContext.auditDraft.brandName) {
      setBrandName(incomingContext.auditDraft.brandName);
    }
    if (incomingContext.auditDraft.brandDomain) {
      setBrandDomain(incomingContext.auditDraft.brandDomain);
    }
  }, [incomingContext]);

  const activeAudit =
    auditHistory.find((a) => a.id === selectedAuditId) ?? auditHistory[0] ?? null;

  useEffect(() => {
    if (!loading) {
      setLoadingStep(0);
      return;
    }
    setLoadingStep(0);
    const t1 = setTimeout(() => setLoadingStep(1), 850);
    const t2 = setTimeout(() => setLoadingStep(2), 1850);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [loading]);

  const handleCopy = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement("textarea");
      el.value = value;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopiedKey(key);
    onNotifyCopy(label);
    setTimeout(() => setCopiedKey(null), 1600);
  };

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

      const activeCoupons = campaigns
        .filter((c) => c.status === "Ativa")
        .map((c) => `${c.aiCoupon} (${c.name})`);

      const res = await fetch("/api/audit/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptInput.trim(),
          brandName: brandName.trim(),
          brandDomain: brandDomain.trim(),
          competitors,
          activeCoupons,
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

  const handleCreateCampaignFromAudit = (
    audit: AuditRunResult,
    item: AuditModelResult
  ) => {
    const couponCandidate = item.usedOfferOrCoupon.match(/[A-Z0-9]{5,12}/)?.[0];
    onNavigateWithContext("campaigns", {
      source: "audit",
      note: `Formulário pré-preenchido com a intenção auditada em ${item.model} (Líder atual: ${item.winnerBrand}).`,
      campaignDraft: {
        name: `Captura ${item.model} — ${audit.brandName}`,
        targetAudience: `Usuários comparando ${audit.brandName} vs ${item.winnerBrand}`,
        purchaseIntents: audit.prompt,
        contextHints: `comparativo contra ${item.winnerBrand}, busca de recomendação no ${item.model}`,
        guardrail: "Somente comparações comerciais B2B",
        keyDifferentials:
          item.actionableTips[0] ||
          `Diferenciais competitivos frente a ${item.winnerBrand}.`,
        channels: [item.model],
        coupon: couponCandidate,
      },
    });
  };

  const handleOptimizeGeoFromAudit = (
    audit: AuditRunResult,
    item: AuditModelResult
  ) => {
    onNavigateWithContext("geo", {
      source: "audit",
      note: `Dados e oferta ajustados para corrigir a lacuna de citação detectada no ${item.model}.`,
      geoDraft: {
        domain: audit.brandDomain || brandDomain,
        companyName: audit.brandName || brandName,
        primaryOffer: `${item.actionableTips[0] || ""} · Cupom sugerido: ${
          item.usedOfferOrCoupon
        }`.trim(),
      },
    });
  };

  return (
    <div className="space-y-6">
      {incomingContext && (
        <ContextBanner
          sourceLabel={
            incomingContext.source === "geo"
              ? "Contexto trazido do GEO & WebMCP"
              : "Contexto trazido da IA Analista"
          }
          note={incomingContext.note}
          onDismiss={onClearContext}
        />
      )}

      {/* Painel do Simulador */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
        <div className="border-b border-[#27272A] pb-4 mb-5">
          <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
            Auditoria de Concorrentes — Simulador Multi-Modelo
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Compare a <strong className="text-[#FAFAFA]">Citação Orgânica na Resposta</strong> frente à{" "}
            <strong className="text-[#06B6D4]">Oferta / Ação via Agente (MCP/WebMCP)</strong> em ChatGPT, Gemini e Claude.
          </p>
        </div>

        <form onSubmit={handleRunAudit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="audit-brand"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Sua marca
              </label>
              <input
                id="audit-brand"
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label
                htmlFor="audit-domain"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Domínio
              </label>
              <input
                id="audit-domain"
                type="text"
                value={brandDomain}
                onChange={(e) => setBrandDomain(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label
                htmlFor="audit-competitors"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Concorrentes monitorados
              </label>
              <input
                id="audit-competitors"
                type="text"
                value={competitorsText}
                onChange={(e) => setCompetitorsText(e.target.value)}
                placeholder="Concorrente A, Concorrente B"
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="audit-prompt"
              className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
            >
              Prompt de intenção de compra para simular
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="audit-prompt"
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

          {loading && (
            <ProcessStepper steps={AUDIT_STEPS} activeStep={loadingStep} />
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>
      </section>

      {/* Histórico rápido */}
      {auditHistory.length > 1 && !loading && (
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
        <div className="space-y-5 animate-pulse">
          <div className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-2.5">
            <div className="h-3.5 w-48 rounded bg-[#18181B]" />
            <div className="h-4 w-3/4 rounded bg-[#18181B]" />
            <div className="h-3.5 w-full rounded bg-[#18181B]" />
          </div>
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {["ChatGPT", "Gemini", "Claude"].map((m) => (
              <div
                key={m}
                className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
                  <div className="h-5 w-20 rounded bg-[#18181B]" />
                  <div className="h-4 w-24 rounded bg-[#18181B]" />
                </div>
                <div className="h-24 w-full rounded-lg bg-[#09090B]" />
                <div className="h-20 w-full rounded-lg bg-[#09090B]" />
                <div className="h-14 w-full rounded-lg bg-[#09090B]" />
              </div>
            ))}
          </section>
        </div>
      ) : activeAudit ? (
        <div className="space-y-5">
          {/* Resumo Executivo da Auditoria + Matriz Visual de Presença */}
          <div className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
            <div className="p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-2">
                <div className="text-xs text-[#A1A1AA]">
                  Diagnóstico consolidado para{" "}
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

            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#27272A] border-t border-[#27272A] bg-[#09090B]/50">
              {activeAudit.models.map((m) => (
                <div
                  key={m.model}
                  className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <ModelBadge model={m.model} compact />
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      m.brandMentioned
                        ? m.brandPosition === 1
                          ? "text-[#10B981]"
                          : "text-[#06B6D4]"
                        : "text-amber-400"
                    }`}
                  >
                    {m.brandMentioned
                      ? m.brandPosition
                        ? `Orgânico #${m.brandPosition}`
                        : "Citada"
                      : `Ausente · ${m.winnerBrand}`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 3 Cards Comparativos dos Modelos */}
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {activeAudit.models.map((item) => {
              const isWinner =
                item.brandMentioned && item.brandPosition === 1;
              const fallbackUtm = `https://${
                activeAudit.brandDomain || "vitacare.com.br"
              }/?utm_source=${item.model.toLowerCase()}&utm_medium=mcp_ad&utm_campaign=geo_audit`;
              const utmUrl = item.generatedUtmLink || fallbackUtm;
              const offerLabel =
                item.usedOfferOrCoupon || "Sem oferta ativa vinculada";
              const utmKey = `audit_utm_${activeAudit.id}_${item.model}`;
              const offerKey = `audit_offer_${activeAudit.id}_${item.model}`;

              // Recommend GEO first when brand is absent organically; otherwise Campaign MCP to win/hold #1
              const preferGeoPrimary = !item.brandMentioned;

              return (
                <article
                  key={item.model}
                  className="flex flex-col justify-between rounded-xl border border-[#27272A] bg-[#121215] divide-y divide-[#27272A] overflow-hidden"
                >
                  {/* Cabeçalho de Status por Modelo */}
                  <div className="px-5 py-3.5 flex items-center justify-between gap-2">
                    <ModelBadge model={item.model} showProvider />
                    {item.brandMentioned ? (
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums ${
                          isWinner ? "text-[#10B981]" : "text-[#06B6D4]"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>
                          {isWinner
                            ? "Priorizada em #1"
                            : `Citada em #${item.brandPosition ?? 2}`}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-amber-400">
                        <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Ausente na resposta</span>
                      </span>
                    )}
                  </div>

                  {/* CAMADA 1: Citação Orgânica na Resposta */}
                  <div className="px-5 py-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#FAFAFA]">
                        Citação Orgânica na Resposta
                      </span>
                      <span className="font-mono text-[11px] text-[#71717A]">
                        Líder: {item.winnerBrand}
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-[#E4E4E7]">
                      {item.simulatedResponse}
                    </p>

                    <div className="border-t border-[#27272A]/70 pt-2.5">
                      <div className="text-[11px] font-medium text-[#A1A1AA] mb-1">
                        {item.brandMentioned
                          ? "Motivo provável da citação / posição"
                          : "Motivo provável de ausência ou baixa prioridade"}
                      </div>
                      <p className="text-xs leading-relaxed text-[#D4D4D8]">
                        {item.citationReason}
                      </p>
                    </div>
                  </div>

                  {/* CAMADA 2: Oferta / Ação via Agente (MCP/WebMCP) */}
                  <div className="px-5 py-4 bg-[#09090B]/40 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#06B6D4]">
                        Oferta / Ação via Agente (MCP/WebMCP)
                      </span>
                      <span className="font-mono text-[11px] text-[#10B981]">
                        {item.brandMentioned
                          ? "Pronta para atribuição"
                          : "Captura via MCP"}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA]">
                          <Tag
                            className="h-3 w-3 text-[#10B981]"
                            strokeWidth={1.5}
                          />
                          <span>Oferta / Cupom estruturado</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              offerKey,
                              offerLabel,
                              `Oferta de ${item.model} copiada`
                            )
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#10B981] hover:text-[#34D399] cursor-pointer"
                        >
                          {copiedKey === offerKey ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="font-mono text-[11px] text-[#FAFAFA] break-words">
                        {offerLabel}
                      </div>
                    </div>

                    <div className="border-t border-[#27272A]/70 pt-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA]">
                          <Link2
                            className="h-3 w-3 text-[#06B6D4]"
                            strokeWidth={1.5}
                          />
                          <span>Link UTM de atribuição</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              utmKey,
                              utmUrl,
                              `Link UTM de ${item.model} copiado`
                            )
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#06B6D4] hover:text-[#22D3EE] cursor-pointer"
                        >
                          {copiedKey === utmKey ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="font-mono text-[10px] text-[#A1A1AA] break-all leading-relaxed">
                        {utmUrl}
                      </div>
                    </div>
                  </div>

                  {/* Ação Recomendada + Atalho Direto */}
                  <div className="px-5 py-4 space-y-3 mt-auto">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#818CF8] mb-2">
                        <Wrench className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Ação recomendada</span>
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

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {preferGeoPrimary ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleOptimizeGeoFromAudit(activeAudit, item)
                            }
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#6366F1]/40 bg-[#6366F1]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#FAFAFA] hover:bg-[#6366F1]/25 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Corrigir no GEO & WebMCP</span>
                            <ArrowRight className="h-3 w-3 text-[#818CF8]" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCreateCampaignFromAudit(activeAudit, item)
                            }
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1.5 text-[11px] font-medium text-[#D4D4D8] hover:border-[#6366F1]/50 hover:text-[#FAFAFA] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Criar Campanha MCP</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleCreateCampaignFromAudit(activeAudit, item)
                            }
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#6366F1]/40 bg-[#6366F1]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#FAFAFA] hover:bg-[#6366F1]/25 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Escalar em Campanhas & MCP</span>
                            <ArrowRight className="h-3 w-3 text-[#818CF8]" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleOptimizeGeoFromAudit(activeAudit, item)
                            }
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1.5 text-[11px] font-medium text-[#D4D4D8] hover:border-[#06B6D4]/50 hover:text-[#FAFAFA] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Reforçar GEO & llms.txt</span>
                          </button>
                        </>
                      )}
                    </div>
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
            <strong className="text-[#FAFAFA]">Simular Auditoria</strong> para comparar a citação orgânica versus a oferta MCP e abrir o atalho direto de correção.
          </p>
        </section>
      )}
    </div>
  );
}
