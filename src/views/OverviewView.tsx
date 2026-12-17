import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Database,
  RefreshCw,
  Send,
  TrendingUp,
} from "lucide-react";
import { CitationChart } from "../components/CitationChart";
import { AI_MODEL_CONFIG, ModelBadge } from "../components/ModelBadge";
import { ProcessStepper } from "../components/ProcessStepper";
import type {
  AIModelKey,
  AnalystAction,
  AuditRunResult,
  Campaign,
  ChatMessage,
  CitationTrendPoint,
  CrossScreenContext,
  NavSection,
  WorkspaceProfile,
} from "../types";

interface OverviewViewProps {
  workspace: WorkspaceProfile;
  campaigns: Campaign[];
  auditHistory: AuditRunResult[];
  trendData: CitationTrendPoint[];
  hasGeoAssets?: boolean;
  onNavigateWithContext: (
    section: NavSection,
    context?: CrossScreenContext
  ) => void;
}

const ALL_AI_MODELS: AIModelKey[] = [
  "Gemini",
  "ChatGPT",
  "Claude",
  "Perplexity",
  "Grok",
];

interface ShareOfVoiceRow {
  model: AIModelKey;
  brandShare: number;
  topCompetitor: string;
  competitorShare: number;
  delta: string;
  sourceLabel: string;
}

const SUGGESTED_QUESTIONS = [
  "Qual campanha trouxe o maior ROAS?",
  "Onde devo aumentar meu lance de CPC?",
  "Como está minha participação no Gemini vs ChatGPT?",
];

const ANALYST_STEPS = [
  "Analisando métricas da conta",
  "Comparando canais de IA",
  "Calculando ROAS e oportunidades",
];

function MiniSparkline({
  values,
  color,
}: {
  values: number[];
  color: string;
}) {
  const w = 72;
  const h = 24;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);

  const points = values
    .map((v, i) => {
      const x = (i / Math.max(values.length - 1, 1)) * w;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <polyline
        points={points}
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function OverviewView({
  workspace,
  campaigns,
  auditHistory,
  trendData,
  hasGeoAssets = false,
  onNavigateWithContext,
}: OverviewViewProps) {
  const [summary, setSummary] = useState<string>("");
  const [summaryLoading, setSummaryLoading] = useState<boolean>(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatStep, setChatStep] = useState(0);
  const [chatError, setChatError] = useState<string | null>(null);

  const shareComputation = useMemo(() => {
    const competitorsList =
      workspace.competitors.length > 0
        ? workspace.competitors
        : ["Concorrente principal"];
    const totalCampaignClicks = Math.max(
      1,
      campaigns.reduce((acc, c) => acc + c.mcpClicks, 0)
    );

    const rows: ShareOfVoiceRow[] = ALL_AI_MODELS.map((model, idx) => {
      const modelAudits = auditHistory
        .map((run) => run.models.find((m) => m.model === model))
        .filter((m): m is NonNullable<typeof m> => Boolean(m));

      if (modelAudits.length > 0) {
        const scores = modelAudits.map((m) => {
          if (!m.brandMentioned) return 9.0;
          if (m.brandPosition === 1) return 54.0;
          if (m.brandPosition === 2) return 42.0;
          if (m.brandPosition === 3) return 33.0;
          return 24.0;
        });
        const avgBrand = Number(
          (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
        );

        const rivalFreq = new Map<string, number>();
        for (const m of modelAudits) {
          const w = m.winnerBrand?.trim();
          if (w && w.toLowerCase() !== workspace.brandName.toLowerCase()) {
            rivalFreq.set(w, (rivalFreq.get(w) || 0) + 1);
          }
        }
        let topCompetitor = competitorsList[idx % competitorsList.length];
        let bestFreq = 0;
        for (const [name, freq] of rivalFreq.entries()) {
          if (freq > bestFreq) {
            bestFreq = freq;
            topCompetitor = name;
          }
        }

        const rivalWinsRatio =
          modelAudits.filter((m) => !m.brandMentioned || m.brandPosition !== 1)
            .length / modelAudits.length;
        const competitorShare = Number(
          Math.max(16, Math.min(62, 22 + rivalWinsRatio * 28)).toFixed(1)
        );

        const deltaVal =
          scores.length >= 2
            ? scores[0] - scores[1]
            : modelAudits[0].brandMentioned
            ? 4.2
            : -2.4;

        return {
          model,
          brandShare: avgBrand,
          topCompetitor,
          competitorShare,
          delta: `${deltaVal >= 0 ? "+" : ""}${deltaVal.toFixed(1).replace(".", ",")}%`,
          sourceLabel: `${modelAudits.length} ${
            modelAudits.length === 1 ? "auditoria" : "auditorias"
          }`,
        };
      }

      const channelCampaigns = campaigns.filter((c) =>
        c.channels.includes(model)
      );
      const channelClicks = channelCampaigns.reduce(
        (acc, c) => acc + c.mcpClicks,
        0
      );
      const clickShare = channelClicks / totalCampaignClicks;
      const brandShare =
        campaigns.length === 0
          ? 0
          : Number(
              Math.min(
                46,
                Math.max(
                  10,
                  14 + channelCampaigns.length * 5.5 + clickShare * 24
                )
              ).toFixed(1)
            );
      const competitorShare =
        campaigns.length === 0
          ? 42.0
          : Number(Math.max(20, 50 - brandShare * 0.45).toFixed(1));
      const deltaVal =
        channelCampaigns.length > 0 ? 1.8 + clickShare * 4.6 : 0;

      return {
        model,
        brandShare,
        topCompetitor: competitorsList[idx % competitorsList.length],
        competitorShare,
        delta: `${deltaVal >= 0 ? "+" : ""}${deltaVal.toFixed(1).replace(".", ",")}%`,
        sourceLabel:
          channelCampaigns.length > 0 ? "sinal MCP ativo" : "sem auditoria",
      };
    });

    const overallShare = Number(
      (
        rows.reduce((acc, r) => acc + r.brandShare, 0) / Math.max(rows.length, 1)
      ).toFixed(1)
    );

    const runScores = [...auditHistory]
      .reverse()
      .map((run) => {
        const vals = run.models.map((m) =>
          !m.brandMentioned
            ? 9
            : m.brandPosition === 1
            ? 54
            : m.brandPosition === 2
            ? 42
            : m.brandPosition === 3
            ? 33
            : 24
        );
        return vals.length > 0
          ? Number(
              (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
            )
          : overallShare;
      });

    const shareDeltaPp =
      runScores.length >= 2
        ? runScores[runScores.length - 1] - runScores[runScores.length - 2]
        : auditHistory.length === 1
        ? Number((overallShare - 24.0).toFixed(1))
        : 0;

    const shareSpark =
      runScores.length >= 3
        ? runScores
        : trendData.slice(-7).map((p, idx, arr) => {
            const progress = (idx + 1) / arr.length;
            const base = Math.max(6, overallShare * 0.76);
            return Number((base + (overallShare - base) * progress).toFixed(1));
          });

    return {
      rows,
      overallShare,
      shareDeltaPp,
      shareSpark,
    };
  }, [auditHistory, campaigns, workspace.brandName, workspace.competitors, trendData]);

  const metrics = useMemo(() => {
    const totalImpressions = campaigns.reduce(
      (acc, c) => acc + c.llmImpressions,
      0
    );
    const totalClicks = campaigns.reduce((acc, c) => acc + c.mcpClicks, 0);
    const totalRevenue = campaigns.reduce(
      (acc, c) => acc + c.attributedRevenue,
      0
    );
    const totalSpend = campaigns.reduce((acc, c) => acc + c.spend, 0);
    const consolidatedRoas = totalSpend > 0 ? totalRevenue / totalSpend : 0;

    const latestTrend = trendData[trendData.length - 1];
    const monthlyCitations =
      Math.round(totalImpressions * 0.082) +
      (latestTrend
        ? latestTrend.ChatGPT +
          latestTrend.Gemini +
          latestTrend.Claude +
          latestTrend.Perplexity
        : 0);

    const firstTrend = trendData[0];
    const firstSum = firstTrend
      ? firstTrend.ChatGPT +
        firstTrend.Gemini +
        firstTrend.Claude +
        firstTrend.Perplexity
      : 0;
    const latestSum = latestTrend
      ? latestTrend.ChatGPT +
        latestTrend.Gemini +
        latestTrend.Claude +
        latestTrend.Perplexity
      : 0;
    const citationGrowthPct =
      firstSum > 0 ? ((latestSum - firstSum) / firstSum) * 100 : 0;

    return {
      monthlyCitations,
      citationGrowthPct,
      shareOfVoice: shareComputation.overallShare,
      totalClicks,
      totalRevenue,
      totalSpend,
      consolidatedRoas,
      activeCount: campaigns.filter((c) => c.status === "Ativa").length,
    };
  }, [campaigns, trendData, shareComputation.overallShare]);

  const citationSpark = useMemo(
    () =>
      trendData
        .slice(-8)
        .map((p) => p.ChatGPT + p.Gemini + p.Claude + p.Perplexity),
    [trendData]
  );

  const clicksSpark = useMemo(() => {
    const base = citationSpark.length > 0 ? citationSpark : [1, 2, 3, 4, 5, 6];
    const peak = Math.max(1, base[base.length - 1]);
    return base.map((v) => Math.round((v / peak) * metrics.totalClicks));
  }, [citationSpark, metrics.totalClicks]);

  const revenueSpark = useMemo(() => {
    const base = citationSpark.length > 0 ? citationSpark : [1, 2, 3, 4, 5, 6];
    const peak = Math.max(1, base[base.length - 1]);
    return base.map((v) => Math.round((v / peak) * metrics.totalRevenue));
  }, [citationSpark, metrics.totalRevenue]);

  useEffect(() => {
    if (!chatLoading) {
      setChatStep(0);
      return;
    }
    setChatStep(0);
    const t1 = setTimeout(() => setChatStep(1), 700);
    const t2 = setTimeout(() => setChatStep(2), 1500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [chatLoading]);

  const fetchSummary = async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const res = await fetch("/api/analyst/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: workspace.brandName,
          metrics,
          campaigns: campaigns.map((c) => ({
            name: c.name,
            status: c.status,
            maxCpc: c.maxCpc,
            mcpClicks: c.mcpClicks,
            conversionRate: c.conversionRate,
            attributedRevenue: c.attributedRevenue,
            spend: c.spend,
            roas: c.roas,
            channels: c.channels,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao carregar análise executiva.");
      }
      setSummary(data.summary);
    } catch (err) {
      setSummaryError(
        err instanceof Error
          ? err.message
          : "Não foi possível conectar à IA Analista."
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  useEffect(() => {
    setMessages([]);
    setChatError(null);
    fetchSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace.id, workspace.brandName, campaigns.length]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput("");
    setChatLoading(true);
    setChatError(null);

    try {
      const res = await fetch("/api/analyst/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          history: nextHistory,
          brandName: workspace.brandName,
          metrics,
          campaigns: campaigns.map((c) => ({
            name: c.name,
            status: c.status,
            maxCpc: c.maxCpc,
            mcpClicks: c.mcpClicks,
            conversionRate: c.conversionRate,
            attributedRevenue: c.attributedRevenue,
            spend: c.spend,
            roas: c.roas,
            channels: c.channels,
            aiCoupon: c.aiCoupon,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao consultar IA Analista.");
      }

      const assistantMsg: ChatMessage = {
        id: `msg_${Date.now()}_a`,
        role: "assistant",
        content: data.answer,
        structured: data.structured,
        timestamp: new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Falha na comunicação com o servidor."
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleSubmitChat = (e: FormEvent) => {
    e.preventDefault();
    sendQuestion(chatInput);
  };

  const handleQuickAction = (action: AnalystAction) => {
    const channel = action.suggestedChannel || "Gemini";
    const intent = action.suggestedIntent || "melhor CRM para clínicas";

    if (action.targetNav === "campaigns") {
      onNavigateWithContext("campaigns", {
        source: "overview",
        note:
          action.contextNote ||
          `Sugestão pré-carregada com foco em ${channel} para ampliar o ROAS.`,
        campaignDraft: {
          name: `Expansão ${channel} — ${workspace.brandName}`,
          purchaseIntents: intent,
          channels: [channel],
          keyDifferentials: `Campanha sugerida pela IA Analista com foco em ${channel}.`,
        },
      });
      return;
    }

    if (action.targetNav === "geo") {
      onNavigateWithContext("geo", {
        source: "overview",
        note:
          action.contextNote ||
          "Oferta de autoridade GEO carregada para otimização imediata.",
        geoDraft: {
          domain: workspace.brandDomain,
          companyName: workspace.brandName,
          primaryOffer: intent,
        },
      });
      return;
    }

    if (action.targetNav === "audit") {
      onNavigateWithContext("audit", {
        source: "overview",
        note:
          action.contextNote ||
          "Prompt carregado a partir da análise da IA Analista.",
        auditDraft: {
          prompt: intent,
          brandName: workspace.brandName,
          brandDomain: workspace.brandDomain,
        },
      });
      return;
    }

    onNavigateWithContext(action.targetNav);
  };

  const formatBRL = (value: number) =>
    value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    });

  const totalShareWeight = Math.max(
    1,
    shareComputation.rows.reduce((acc, r) => acc + r.brandShare, 0)
  );

  const modelColorMap: Record<AIModelKey, string> = {
    Gemini: AI_MODEL_CONFIG.Gemini.accentHex,
    ChatGPT: AI_MODEL_CONFIG.ChatGPT.accentHex,
    Claude: AI_MODEL_CONFIG.Claude.accentHex,
    Perplexity: AI_MODEL_CONFIG.Perplexity.accentHex,
    Grok: AI_MODEL_CONFIG.Grok.accentHex,
  };

  return (
    <div className="space-y-6">
      {/* Resumo Executivo & Consulta aos Dados */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-sm font-semibold text-[#FAFAFA] tracking-tight">
                  Analista de Receita
                </h2>
                <span className="text-xs text-[#52525B]" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs text-[#A1A1AA] truncate">
                  Resumo executivo e perguntas sobre atribuição
                </span>
              </div>

              <button
                type="button"
                onClick={fetchSummary}
                disabled={summaryLoading}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-[#3F3F46] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${summaryLoading ? "animate-spin" : ""}`}
                  strokeWidth={1.5}
                />
                <span>Atualizar análise</span>
              </button>
            </div>

            {summaryLoading ? (
              <div className="space-y-2 py-1 animate-pulse">
                <div className="h-3.5 w-11/12 rounded bg-[#18181B]" />
                <div className="h-3.5 w-4/5 rounded bg-[#18181B]" />
              </div>
              ) : summaryError ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                    <span>{summaryError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={fetchSummary}
                    className="font-medium text-red-100 underline hover:no-underline shrink-0 cursor-pointer"
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-[#E4E4E7]">
                  {summary}
                </p>
              )}

              {/* Suggested quick prompts */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendQuestion(q)}
                    disabled={chatLoading}
                    className="rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-xs text-[#A1A1AA] hover:border-[#6366F1]/50 hover:text-[#FAFAFA] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Chat Thread Estruturado + Etapas de Processamento */}
          {(messages.length > 0 || chatLoading || chatError) && (
            <div className="mt-4 border-t border-[#27272A] pt-4 space-y-4 max-h-[340px] overflow-y-auto pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div className="flex items-center gap-2 text-[11px] text-[#71717A]">
                    <span>
                      {msg.role === "user" ? "Você" : "Analista"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  </div>

                  {msg.role === "user" ? (
                    <div className="max-w-2xl rounded-lg bg-[#18181B] px-3.5 py-2 text-xs leading-relaxed text-[#FAFAFA]">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="w-full max-w-4xl border-t border-[#27272A] pt-3 space-y-3">
                      <div>
                        <div className="text-[11px] font-medium text-[#06B6D4] mb-1">
                          Resumo direto
                        </div>
                        <p className="text-xs leading-relaxed text-[#E4E4E7]">
                          {msg.structured?.directSummary || msg.content}
                        </p>
                      </div>

                      {msg.structured &&
                        msg.structured.analyzedBasis.length > 0 && (
                          <div className="border-t border-[#27272A]/70 pt-2.5">
                            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#A1A1AA] mb-1.5">
                              <Database
                                className="h-3 w-3 text-[#71717A]"
                                strokeWidth={1.5}
                              />
                              <span>Base de dados e canais analisados</span>
                            </div>
                            <ul className="space-y-1 text-[11px] text-[#D4D4D8] font-mono tabular-nums">
                              {msg.structured.analyzedBasis.map((basis, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-baseline gap-2"
                                >
                                  <span className="text-[#52525B]">·</span>
                                  <span>{basis}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {msg.structured?.recommendedAction && (
                        <div className="border-t border-[#27272A]/70 pt-2.5 flex items-center justify-between gap-3">
                          <span className="text-[11px] text-[#71717A]">
                            Próximo passo sugerido
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickAction(
                                msg.structured!.recommendedAction!
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#6366F1]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>
                              {msg.structured.recommendedAction.label}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#818CF8]" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {chatLoading && (
                <div className="space-y-2.5">
                  <ProcessStepper
                    steps={ANALYST_STEPS}
                    activeStep={chatStep}
                    compact
                  />
                  <div className="pt-2 space-y-2 animate-pulse">
                    <div className="h-3 w-28 rounded bg-[#18181B]" />
                    <div className="h-3.5 w-11/12 rounded bg-[#18181B]" />
                    <div className="h-3.5 w-3/4 rounded bg-[#18181B]" />
                  </div>
                </div>
              )}

              {chatError && (
                <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                  <AlertCircle className="h-3.5 w-3.5 text-red-400 shrink-0" />
                  <span>{chatError}</span>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmitChat} className="mt-4 flex items-center gap-2">
            <input
              type="text"
              aria-label="Perguntar à IA Analista sobre seus dados"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Pergunte sobre seus dados (ex: Qual canal converte melhor com cupom GEMINI15?)"
              className="flex-1 h-10 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#6366F1] transition-colors"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || chatLoading}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Perguntar</span>
            </button>
          </form>
      </section>

      {/* Faixa Unificada de KPIs Executivos estilo OpenRouter (1px divisórias + micro-sparklines) */}
      <section
        aria-label="Indicadores principais"
        className="rounded-xl border border-[#27272A] bg-[#121215] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#27272A] overflow-hidden"
      >
        <div className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Citações em IAs (30d)</span>
            <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-[#10B981]">
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              {metrics.citationGrowthPct >= 0 ? "+" : ""}
              {metrics.citationGrowthPct.toFixed(1).replace(".", ",")}%
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="font-mono text-2xl font-semibold tracking-tight text-[#FAFAFA] tabular-nums">
                {metrics.monthlyCitations.toLocaleString("pt-BR")}
              </div>
              <div className="mt-1 text-[11px] text-[#71717A]">
                ChatGPT, Gemini, Claude, Perplexity
              </div>
            </div>
            <MiniSparkline values={citationSpark} color="#6366F1" />
          </div>
        </div>

        <div className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Share of Voice vs Concorrentes</span>
            <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-[#06B6D4]">
              <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              {shareComputation.shareDeltaPp >= 0 ? "+" : ""}
              {shareComputation.shareDeltaPp.toFixed(1).replace(".", ",")} p.p.
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono text-2xl font-semibold tracking-tight text-[#FAFAFA] tabular-nums">
                {metrics.shareOfVoice.toFixed(1).replace(".", ",")}%
              </div>
              <div className="mt-1 text-[11px] text-[#71717A] truncate">
                Contra {workspace.competitors.slice(0, 3).join(", ")}
              </div>
            </div>
            <MiniSparkline
              values={shareComputation.shareSpark}
              color="#06B6D4"
            />
          </div>
        </div>

        <div className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Cliques via MCP/UTM</span>
            <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-[#10B981]">
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              {metrics.activeCount} ativas
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="font-mono text-2xl font-semibold tracking-tight text-[#FAFAFA] tabular-nums">
                {metrics.totalClicks.toLocaleString("pt-BR")}
              </div>
              <div className="mt-1 text-[11px] text-[#71717A]">
                Redirecionamentos /t/ rastreados
              </div>
            </div>
            <MiniSparkline values={clicksSpark} color="#06B6D4" />
          </div>
        </div>

        <div className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Receita Atribuída (ROAS)</span>
            <span className="font-mono tabular-nums font-semibold text-[#10B981]">
              {metrics.consolidatedRoas.toFixed(1).replace(".", ",")}x ROAS
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="font-mono text-2xl font-semibold tracking-tight text-[#10B981] tabular-nums">
                {formatBRL(metrics.totalRevenue)}
              </div>
              <div className="mt-1 text-[11px] text-[#71717A] font-mono tabular-nums">
                Investido: {formatBRL(metrics.totalSpend)}
              </div>
            </div>
            <MiniSparkline values={revenueSpark} color="#10B981" />
          </div>
        </div>
      </section>

      {/* Gráfico estilo OpenRouter + Ranking de Motores */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <CitationChart data={trendData} />
        </div>

        <div className="xl:col-span-4 rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
                Ranking Share of Voice
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                {auditHistory.length > 0
                  ? `Baseado em ${auditHistory.length} auditoria(s) da conta`
                  : "Participação estimada pelos canais MCP ativos"}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigateWithContext("campaigns", {
                  source: "overview",
                  note: `Oportunidade detectada para ${workspace.brandName}: Perplexity e Claude com espaço para captura sobre ${workspace.competitors[0] || "concorrentes"}.`,
                  campaignDraft: {
                    name: `Captura Perplexity & Claude — ${workspace.brandName}`,
                    purchaseIntents: `alternativa ao ${workspace.competitors[0] || workspace.sector}, melhor ${workspace.sector}`,
                    channels: ["Perplexity", "Claude"],
                  },
                })
              }
              className="text-xs font-medium text-[#818CF8] hover:text-[#6366F1] transition-colors cursor-pointer whitespace-nowrap"
            >
              Ajustar lances →
            </button>
          </div>

          {/* Barra composta de distribuição entre os 5 motores */}
          <div className="px-5 py-3 border-b border-[#27272A] bg-[#09090B]/50">
            <div className="flex h-2 w-full rounded-full overflow-hidden gap-0.5">
              {shareComputation.rows.map((row) => (
                <div
                  key={row.model}
                  title={`${row.model}: ${row.brandShare}%`}
                  style={{
                    width: `${(row.brandShare / totalShareWeight) * 100}%`,
                    backgroundColor: modelColorMap[row.model],
                  }}
                />
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#27272A] px-5 flex-1">
            {shareComputation.rows.map((row, index) => (
              <div key={row.model} className="py-3.5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[11px] text-[#71717A] tabular-nums w-4">
                      {index + 1}.
                    </span>
                    <ModelBadge model={row.model} showProvider />
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs tabular-nums shrink-0">
                    <span className="text-[#10B981]">{row.delta}</span>
                    <span className="font-semibold text-[#FAFAFA]">
                      {row.brandShare.toFixed(1).replace(".", ",")}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#09090B] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${row.brandShare}%`,
                      backgroundColor: modelColorMap[row.model],
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#71717A]">
                  <span>
                    Rival: {row.topCompetitor} · {row.sourceLabel}
                  </span>
                  <span className="font-mono tabular-nums">
                    {row.competitorShare.toFixed(1).replace(".", ",")}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Prontidão de Lançamento (Go-Live) */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#FAFAFA] tracking-tight">
            Prontidão de Operação (Go-Live) — {workspace.brandName}
          </h2>
          <span className="font-mono text-[11px] text-[#71717A]">
            Humanos + Agentes MCP
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#27272A]">
          {[
            {
              label: "Domínio & Concorrentes",
              done: Boolean(workspace.brandDomain && workspace.competitors.length > 0),
              detail: workspace.brandDomain,
              cta: "Configurar",
              target: "settings" as NavSection,
            },
            {
              label: "Campanhas MCP & UTM",
              done: metrics.activeCount > 0,
              detail: `${metrics.activeCount} ativas`,
              cta: "Gerenciar",
              target: "campaigns" as NavSection,
            },
            {
              label: "llms.txt & WebMCP",
              done: hasGeoAssets,
              detail: hasGeoAssets ? "Gerado na conta" : "Pendente gerar",
              cta: "Abrir GEO",
              target: "geo" as NavSection,
            },
            {
              label: "Servidor MCP & Skills",
              done: Boolean(workspace.mcpApiKey),
              detail: `/api/mcp/${workspace.id}`,
              cta: "Conectar IAs",
              target: "integrations" as NavSection,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {item.done ? (
                  <CheckCircle2
                    className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5"
                    strokeWidth={1.75}
                  />
                ) : (
                  <Circle
                    className="h-4 w-4 text-[#71717A] shrink-0 mt-0.5"
                    strokeWidth={1.75}
                  />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#FAFAFA] truncate">
                    {item.label}
                  </div>
                  <div className="font-mono text-[11px] text-[#71717A] truncate mt-0.5">
                    {item.detail}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateWithContext(item.target)}
                className="text-[11px] font-medium text-[#818CF8] hover:text-[#6366F1] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.cta} →
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

