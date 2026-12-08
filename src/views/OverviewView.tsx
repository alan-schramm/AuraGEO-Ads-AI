import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  RefreshCw,
  Send,
  TrendingUp,
} from "lucide-react";
import { CitationChart } from "../components/CitationChart";
import { ModelBadge } from "../components/ModelBadge";
import type {
  AIModelKey,
  Campaign,
  ChatMessage,
  CitationTrendPoint,
  WorkspaceProfile,
} from "../types";

interface OverviewViewProps {
  workspace: WorkspaceProfile;
  campaigns: Campaign[];
  trendData: CitationTrendPoint[];
  onNavigateCampaigns: () => void;
}

const SHARE_OF_VOICE_BREAKDOWN: Array<{
  model: AIModelKey;
  brandShare: number;
  topCompetitor: string;
  competitorShare: number;
  delta: string;
}> = [
  {
    model: "Gemini",
    brandShare: 41.2,
    topCompetitor: "Feegow",
    competitorShare: 33.8,
    delta: "+6.4%",
  },
  {
    model: "ChatGPT",
    brandShare: 36.8,
    topCompetitor: "iClinic",
    competitorShare: 38.1,
    delta: "+4.1%",
  },
  {
    model: "Claude",
    brandShare: 33.4,
    topCompetitor: "Feegow",
    competitorShare: 35.0,
    delta: "+5.2%",
  },
  {
    model: "Perplexity",
    brandShare: 29.5,
    topCompetitor: "Doctoralia Pro",
    competitorShare: 41.2,
    delta: "+3.8%",
  },
  {
    model: "Grok",
    brandShare: 24.1,
    topCompetitor: "iClinic",
    competitorShare: 31.4,
    delta: "+2.1%",
  },
];

const SUGGESTED_QUESTIONS = [
  "Qual campanha trouxe o maior ROAS?",
  "Onde devo aumentar meu lance de CPC?",
  "Como está minha participação no Gemini vs ChatGPT?",
];

export function OverviewView({
  workspace,
  campaigns,
  trendData,
  onNavigateCampaigns,
}: OverviewViewProps) {
  const [summary, setSummary] = useState<string>("");
  const [summaryLoading, setSummaryLoading] = useState<boolean>(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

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

    const shareOfVoice = 34.8;

    return {
      monthlyCitations,
      shareOfVoice,
      totalClicks,
      totalRevenue,
      totalSpend,
      consolidatedRoas,
      activeCount: campaigns.filter((c) => c.status === "Ativa").length,
    };
  }, [campaigns, trendData]);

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
    fetchSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace.brandName, campaigns.length]);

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

  const formatBRL = (value: number) =>
    value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    });

  return (
    <div className="space-y-6">
      {/* Bloco IA Analista em destaque no topo com borda gradiente sutil */}
      <section className="rounded-xl p-[1px] bg-gradient-to-r from-[#6366F1]/55 via-[#27272A] to-[#06B6D4]/55">
        <div className="rounded-[11px] bg-[#121215] p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex-1 min-w-0 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md border border-[#6366F1]/40 bg-[#6366F1]/10 text-[#818CF8]">
                    <Bot className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <h2 className="text-sm font-semibold text-[#FAFAFA] tracking-tight">
                    IA Analista
                  </h2>
                  <span className="text-xs text-[#52525B]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs text-[#A1A1AA]">
                    Diagnóstico financeiro em linguagem natural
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
                <div className="space-y-2 py-1">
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

          {/* Chat Thread (when active) + Chat Input */}
          {(messages.length > 0 || chatError) && (
            <div className="mt-4 border-t border-[#27272A] pt-4 space-y-3 max-h-60 overflow-y-auto pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1 ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div className="flex items-center gap-2 text-[11px] text-[#71717A]">
                    <span>
                      {msg.role === "user" ? "Você" : "IA Analista"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  </div>
                  <div
                    className={`max-w-3xl rounded-lg border px-3.5 py-2 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "border-[#6366F1]/35 bg-[#6366F1]/10 text-[#FAFAFA]"
                        : "border-[#27272A] bg-[#09090B] text-[#E4E4E7]"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="text-xs text-[#A1A1AA] font-mono">
                  Consultando telemetria de campanhas...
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
        </div>
      </section>

      {/* 4 KPIs Executivos */}
      <section
        aria-label="Indicadores principais"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Citações em IAs (30d)</span>
            <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-[#10B981]">
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              +24,6%
            </span>
          </div>
          <div className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-[#FAFAFA] tabular-nums">
            {metrics.monthlyCitations.toLocaleString("pt-BR")}
          </div>
          <div className="mt-1.5 text-xs text-[#71717A]">
            ChatGPT, Gemini, Claude e Perplexity
          </div>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Share of Voice vs Concorrentes</span>
            <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-[#06B6D4]">
              <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              +5,1 p.p.
            </span>
          </div>
          <div className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-[#FAFAFA] tabular-nums">
            {metrics.shareOfVoice.toFixed(1).replace(".", ",")}%
          </div>
          <div className="mt-1.5 text-xs text-[#71717A] truncate">
            Contra {workspace.competitors.slice(0, 3).join(", ")}
          </div>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Cliques via MCP/UTM</span>
            <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-[#10B981]">
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              +18,3%
            </span>
          </div>
          <div className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-[#FAFAFA] tabular-nums">
            {metrics.totalClicks.toLocaleString("pt-BR")}
          </div>
          <div className="mt-1.5 text-xs text-[#71717A]">
            {metrics.activeCount} campanhas MCP ativas
          </div>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Receita Atribuída (ROAS)</span>
            <span className="font-mono tabular-nums font-semibold text-[#10B981]">
              {metrics.consolidatedRoas.toFixed(1).replace(".", ",")}x ROAS
            </span>
          </div>
          <div className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-[#10B981] tabular-nums">
            {formatBRL(metrics.totalRevenue)}
          </div>
          <div className="mt-1.5 text-xs text-[#71717A] font-mono tabular-nums">
            Investido: {formatBRL(metrics.totalSpend)}
          </div>
        </div>
      </section>

      {/* Gráfico de Linha + Share of Voice por Modelo */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <CitationChart data={trendData} />
        </div>

        <div className="xl:col-span-4 rounded-xl border border-[#27272A] bg-[#121215] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
                  Share of Voice por Motor
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Presença da marca vs líder rival
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateCampaigns}
                className="text-xs font-medium text-[#818CF8] hover:text-[#6366F1] transition-colors cursor-pointer whitespace-nowrap"
              >
                Ajustar lances →
              </button>
            </div>

            <div className="divide-y divide-[#27272A]">
              {SHARE_OF_VOICE_BREAKDOWN.map((row) => (
                <div key={row.model} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <ModelBadge model={row.model} />
                    <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                      <span className="text-[#10B981]">{row.delta}</span>
                      <span className="font-semibold text-[#FAFAFA]">
                        {row.brandShare.toFixed(1).replace(".", ",")}%
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#09090B] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#6366F1] to-[#06B6D4]"
                      style={{ width: `${row.brandShare}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#71717A]">
                    <span>Líder rival: {row.topCompetitor}</span>
                    <span className="font-mono tabular-nums">
                      {row.competitorShare.toFixed(1).replace(".", ",")}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
