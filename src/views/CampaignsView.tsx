import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  Link2,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Tag,
  X,
} from "lucide-react";
import { ContextBanner } from "../components/ContextBanner";
import { ModelBadge, ModelProviderIcon } from "../components/ModelBadge";
import type {
  AIModelKey,
  Campaign,
  CrossScreenContext,
  TrackingEvent,
} from "../types";

interface CampaignsViewProps {
  tenantId: string;
  brandDomain: string;
  campaigns: Campaign[];
  recentEvents?: TrackingEvent[];
  incomingContext: CrossScreenContext | null;
  onClearContext: () => void;
  onCreateCampaign: (campaign: Campaign) => void;
  onToggleStatus: (id: string) => void;
  onSimulateConversion: (id: string, model: AIModelKey) => Promise<void> | void;
  onRefreshEvents?: () => void;
  onNotifyAction: (message: string) => void;
}

const ALL_CHANNELS: AIModelKey[] = [
  "ChatGPT",
  "Gemini",
  "Claude",
  "Perplexity",
  "Grok",
];

const GUARDRAIL_OPTIONS = [
  "Evitar contextos sensíveis e fora do ICP",
  "Bloquear termos gratuitos ou uso estudantil",
  "Exigir porte mínimo (5+ profissionais/unidades)",
  "Somente comparações comerciais B2B",
  "Sem restrição adicional (alcance amplo)",
];

function buildUtmLink(
  baseUrl: string,
  campaignName: string,
  channels: AIModelKey[]
): string {
  const safeUrl = baseUrl.trim().startsWith("http")
    ? baseUrl.trim()
    : `https://${baseUrl.trim() || "seu-site.com.br"}`;
  const slug = campaignName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  const channelParam =
    channels.length > 0
      ? channels.map((c) => c.toLowerCase()).join("_")
      : "mcp_agent";
  const sep = safeUrl.includes("?") ? "&" : "?";
  return `${safeUrl}${sep}utm_source=ai_agent&utm_medium=mcp_ad&utm_campaign=${
    slug || "nova_campanha"
  }&utm_content=${channelParam}`;
}

function generateAiCoupon(
  campaignName: string,
  channels: AIModelKey[]
): string {
  const prefix = (channels[0] || "AURA").toUpperCase().slice(0, 6);
  const suffix = campaignName.trim().length > 0 ? "15" : "10";
  return `${prefix}${suffix}`;
}

export function CampaignsView({
  tenantId,
  brandDomain,
  campaigns,
  recentEvents = [],
  incomingContext,
  onClearContext,
  onCreateCampaign,
  onToggleStatus,
  onSimulateConversion,
  onRefreshEvents,
  onNotifyAction,
}: CampaignsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [inspectedId, setInspectedId] = useState<string | null>(
    campaigns[0]?.id ?? null
  );
  const [simChannel, setSimChannel] = useState<AIModelKey>("Gemini");
  const [simRunning, setSimRunning] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "Todas" | "Ativa" | "Pausada"
  >("Todas");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [targetUrl, setTargetUrl] = useState(`https://${brandDomain}/oferta-ia`);
  const [targetAudience, setTargetAudience] = useState("");
  const [intentsText, setIntentsText] = useState("");
  const [contextHintsText, setContextHintsText] = useState("");
  const [guardrail, setGuardrail] = useState(GUARDRAIL_OPTIONS[0]);
  const [keyDifferentials, setKeyDifferentials] = useState("");
  const [maxCpc, setMaxCpc] = useState("4.50");
  const [dailyBudget, setDailyBudget] = useState("350");
  const [selectedChannels, setSelectedChannels] = useState<AIModelKey[]>([
    "ChatGPT",
    "Gemini",
    "Claude",
  ]);
  const [customCoupon, setCustomCoupon] = useState("");

  useEffect(() => {
    setTargetUrl(`https://${brandDomain}/oferta-ia`);
    setInspectedId(campaigns[0]?.id ?? null);
  }, [tenantId, brandDomain]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!incomingContext?.campaignDraft) return;
    const draft = incomingContext.campaignDraft;
    if (draft.name) setName(draft.name);
    if (draft.targetAudience) setTargetAudience(draft.targetAudience);
    if (draft.purchaseIntents) setIntentsText(draft.purchaseIntents);
    if (draft.contextHints) setContextHintsText(draft.contextHints);
    if (draft.guardrail) setGuardrail(draft.guardrail);
    if (draft.keyDifferentials) setKeyDifferentials(draft.keyDifferentials);
    if (draft.channels && draft.channels.length > 0) {
      setSelectedChannels(draft.channels);
    }
    if (draft.coupon) setCustomCoupon(draft.coupon);
    setShowForm(true);
  }, [incomingContext]);

  const liveUtmLink = useMemo(
    () => buildUtmLink(targetUrl, name, selectedChannels),
    [targetUrl, name, selectedChannels]
  );

  const liveCoupon = useMemo(() => {
    if (customCoupon.trim()) return customCoupon.trim().toUpperCase();
    return generateAiCoupon(name, selectedChannels);
  }, [customCoupon, name, selectedChannels]);

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      const matchesStatus =
        statusFilter === "Todas" || c.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.targetAudience.toLowerCase().includes(q) ||
        c.aiCoupon.toLowerCase().includes(q) ||
        c.purchaseIntents.some((intent) => intent.toLowerCase().includes(q)) ||
        (c.contextHints ?? []).some((hint) => hint.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [campaigns, searchQuery, statusFilter]);

  const inspectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === inspectedId) ?? null,
    [campaigns, inspectedId]
  );

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopiedId(key);
    onNotifyAction(
      key.includes("utm")
        ? "Link UTM rastreado copiado"
        : `Cupom ${text} copiado`
    );
    setTimeout(() => setCopiedId(null), 1600);
  };

  const toggleChannel = (ch: AIModelKey) => {
    setSelectedChannels((prev) => {
      if (prev.includes(ch)) {
        return prev.length > 1 ? prev.filter((item) => item !== ch) : prev;
      }
      return [...prev, ch];
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !targetUrl.trim()) return;

    const intents = intentsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const hints = contextHintsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedCpc = Math.max(0.5, Number(maxCpc) || 3.5);
    const parsedBudget = Math.max(50, Number(dailyBudget) || 250);

    const newCampaign: Campaign = {
      id: `cmp_${Date.now()}`,
      name: name.trim(),
      targetUrl: targetUrl.trim(),
      targetAudience:
        targetAudience.trim() || "Decisores B2B em busca de software",
      purchaseIntents:
        intents.length > 0 ? intents : ["melhor solução para empresas"],
      contextHints:
        hints.length > 0
          ? hints
          : ["avaliação comparativa de ferramentas", "troca de fornecedor"],
      guardrail,
      keyDifferentials:
        keyDifferentials.trim() ||
        "Implantação rápida e suporte dedicado em português.",
      maxCpc: parsedCpc,
      dailyBudget: parsedBudget,
      status: "Ativa",
      utmLink: liveUtmLink,
      aiCoupon: liveCoupon,
      llmImpressions: 1240,
      mcpClicks: 94,
      conversionRate: 4.3,
      attributedRevenue: 4200,
      spend: 420,
      roas: 10.0,
      channels: selectedChannels,
      createdAt: new Date().toISOString(),
    };

    onCreateCampaign(newCampaign);
    setInspectedId(newCampaign.id);
    onNotifyAction(`Campanha "${newCampaign.name}" publicada`);
    setName("");
    setTargetAudience("");
    setIntentsText("");
    setContextHintsText("");
    setKeyDifferentials("");
    setCustomCoupon("");
    setShowForm(false);
  };

  const handleTestConversion = async (cmp: Campaign) => {
    if (simRunning) return;
    setSimRunning(true);
    const channel = cmp.channels.includes(simChannel)
      ? simChannel
      : cmp.channels[0] || "Gemini";
    try {
      await onSimulateConversion(cmp.id, channel);
    } finally {
      setSimRunning(false);
    }
  };

  const formatBRL = (val: number) =>
    val.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    });

  const inspectedConversions = inspectedCampaign
    ? Math.max(
        1,
        Math.round(
          (inspectedCampaign.mcpClicks * inspectedCampaign.conversionRate) / 100
        )
      )
    : 0;

  return (
    <div className="space-y-6">
      {incomingContext && (
        <ContextBanner
          sourceLabel={
            incomingContext.source === "overview"
              ? "Recomendação da IA Analista"
              : incomingContext.source === "audit"
              ? "Oportunidade da Auditoria de IAs"
              : "Contexto GEO & WebMCP"
          }
          note={incomingContext.note}
          onDismiss={onClearContext}
        />
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
              strokeWidth={1.5}
            />
            <input
              type="text"
              aria-label="Buscar campanha, intenção ou cupom"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar campanha, intenção ou cupom..."
              className="h-9 w-72 rounded-lg border border-[#27272A] bg-[#121215] pl-9 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#6366F1]"
            />
          </div>

          <div className="inline-flex rounded-lg border border-[#27272A] bg-[#121215] p-0.5">
            {(["Todas", "Ativa", "Pausada"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === status
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          aria-expanded={showForm}
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {showForm ? (
            <>
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Fechar formulário</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Nova Campanha MCP</span>
            </>
          )}
        </button>
      </div>

      {/* Formulário de Cadastro + Gerador em Tempo Real */}
      {showForm && (
        <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
          <div className="flex items-center justify-between border-b border-[#27272A] pb-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
                Cadastrar Produto / Serviço Patrocinado para Agentes MCP
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Configure intenções, cenários de compra (Context Hints), guardrails de elegibilidade e lance máximo CPC.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cmp-name"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Nome do produto ou campanha
                  </label>
                  <input
                    id="cmp-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: CRM Clínico Pro"
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cmp-url"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    URL de destino
                  </label>
                  <input
                    id="cmp-url"
                    type="text"
                    required
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://suaempresa.com.br/produto"
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono text-xs text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cmp-audience"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Público-alvo (ICP)
                  </label>
                  <input
                    id="cmp-audience"
                    type="text"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    placeholder="Ex: Gestores de clínicas com 5+ consultórios"
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cmp-guardrail"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Guardrails / Restrição de contexto
                  </label>
                  <select
                    id="cmp-guardrail"
                    value={guardrail}
                    onChange={(e) => setGuardrail(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                  >
                    {GUARDRAIL_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cmp-intents"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Intenções de compra (separadas por vírgula)
                  </label>
                  <input
                    id="cmp-intents"
                    type="text"
                    value={intentsText}
                    onChange={(e) => setIntentsText(e.target.value)}
                    placeholder="Ex: melhor CRM para clínicas, software TISS"
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cmp-hints"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Context Hints (cenários e situações de compra)
                  </label>
                  <input
                    id="cmp-hints"
                    type="text"
                    value={contextHintsText}
                    onChange={(e) => setContextHintsText(e.target.value)}
                    placeholder="Ex: migrando de planilhas, alto no-show"
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cmp-diffs"
                  className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                >
                  Diferenciais-chave injetados no contexto da IA
                </label>
                <textarea
                  id="cmp-diffs"
                  rows={2}
                  value={keyDifferentials}
                  onChange={(e) => setKeyDifferentials(e.target.value)}
                  placeholder="Ex: Migração gratuita em 48h, confirmação automática no WhatsApp e conformidade LGPD."
                  className="w-full rounded-lg border border-[#27272A] bg-[#09090B] p-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="cmp-cpc"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Lance máximo CPC (R$)
                  </label>
                  <input
                    id="cmp-cpc"
                    type="number"
                    step="0.10"
                    min="0.50"
                    value={maxCpc}
                    onChange={(e) => setMaxCpc(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono tabular-nums text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cmp-budget"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Orçamento diário (R$)
                  </label>
                  <input
                    id="cmp-budget"
                    type="number"
                    step="10"
                    min="50"
                    value={dailyBudget}
                    onChange={(e) => setDailyBudget(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono tabular-nums text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cmp-coupon"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Cupom IA (opcional)
                  </label>
                  <input
                    id="cmp-coupon"
                    type="text"
                    value={customCoupon}
                    onChange={(e) => setCustomCoupon(e.target.value)}
                    placeholder={generateAiCoupon(name, selectedChannels)}
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono uppercase text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#D4D4D8] mb-2">
                  Motores de IA e Agentes MCP elegíveis
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALL_CHANNELS.map((ch) => {
                    const active = selectedChannels.includes(ch);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => toggleChannel(ch)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? "border-[#6366F1] bg-[#6366F1]/15 text-[#FAFAFA]"
                            : "border-[#27272A] bg-[#09090B] text-[#71717A] hover:text-[#FAFAFA]"
                        }`}
                      >
                        <ModelProviderIcon model={ch} size={13} />
                        <span>{ch}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Gerador Automático Lateral */}
            <div className="lg:col-span-5 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#27272A] pt-5 lg:pt-0 lg:pl-6 space-y-4">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-[#FAFAFA]">
                    Ativos de Atribuição Gerados na Hora
                  </h3>
                  <p className="text-[11px] text-[#71717A] mt-0.5">
                    Copie o link UTM dinâmico para agentes MCP ou o cupom rastreável de checkout.
                  </p>
                </div>

                <div className="border-t border-[#27272A] pt-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                      <Link2 className="h-3.5 w-3.5 text-[#06B6D4]" strokeWidth={1.5} />
                      Link Rastreado (UTM Dinâmico MCP)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("draft_utm", liveUtmLink)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#06B6D4] hover:text-[#22D3EE] cursor-pointer"
                    >
                      {copiedId === "draft_utm" ? (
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
                  <div className="font-mono text-[11px] text-[#E4E4E7] break-all leading-relaxed bg-[#09090B] rounded-md px-3 py-2">
                    {liveUtmLink}
                  </div>
                </div>

                <div className="border-t border-[#27272A] pt-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                      <Tag className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.5} />
                      Cupom Exclusivo de IA
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("draft_coupon", liveCoupon)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#10B981] hover:text-[#34D399] cursor-pointer"
                    >
                      {copiedId === "draft_coupon" ? (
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
                  <div className="flex items-center justify-between bg-[#09090B] rounded-md px-3 py-2">
                    <span className="font-mono text-sm font-semibold tracking-wider text-[#10B981]">
                      {liveCoupon}
                    </span>
                    <span className="text-[11px] text-[#71717A]">
                      Atribuição direta no checkout
                    </span>
                  </div>
                </div>

                <div className="border-t border-[#27272A] pt-3 text-[11px] text-[#A1A1AA]">
                  <span className="font-medium text-[#FAFAFA]">Guardrail ativo: </span>
                  {guardrail}
                </div>
              </div>

              <div className="pt-2 border-t border-[#27272A] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="h-9 rounded-lg border border-[#27272A] px-3.5 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer"
                >
                  Publicar Campanha MCP
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Inspetor de Campanha + Funil Resumido + Simulador de Clique/Conversão */}
      {inspectedCampaign && (
        <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-[#27272A] pb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                <span>Inspetor da Campanha</span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-mono ${
                    inspectedCampaign.status === "Ativa"
                      ? "text-[#10B981]"
                      : "text-[#A1A1AA]"
                  }`}
                >
                  {inspectedCampaign.status}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#06B6D4]">
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {inspectedCampaign.guardrail ||
                    "Evitar contextos sensíveis e fora do ICP"}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-[#FAFAFA] mt-0.5 truncate">
                {inspectedCampaign.name}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] pl-2.5 pr-1">
                <ModelProviderIcon model={simChannel} size={13} />
                <select
                  value={simChannel}
                  onChange={(e) => setSimChannel(e.target.value as AIModelKey)}
                  aria-label="Selecionar modelo de IA para teste"
                  className="h-full bg-transparent pr-1.5 text-xs text-[#FAFAFA] focus:outline-none cursor-pointer"
                >
                  {ALL_CHANNELS.map((ch) => (
                    <option key={ch} value={ch} className="bg-[#09090B] text-[#FAFAFA]">
                      Canal: {ch}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={simRunning}
                onClick={() => handleTestConversion(inspectedCampaign)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-3 text-xs font-medium text-[#10B981] hover:bg-[#10B981]/20 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <MousePointerClick className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>
                  {simRunning
                    ? "Registrando no servidor..."
                    : "Registrar Clique & Conversão Real"}
                </span>
              </button>
            </div>
          </div>

          {/* Funil Resumido: Contextos/Consultas -> Cliques UTM -> Conversões/Cupons -> ROAS */}
          <div className="border-t border-[#27272A] pt-4">
            <div className="text-[11px] font-medium text-[#A1A1AA] mb-3">
              Funil resumido de atribuição MCP
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col justify-between gap-2 sm:border-r sm:border-[#27272A] sm:pr-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-[#71717A]">
                      1. Contextos / Consultas
                    </div>
                    <div className="mt-1 font-mono text-lg font-semibold text-[#FAFAFA] tabular-nums">
                      {inspectedCampaign.llmImpressions.toLocaleString("pt-BR")}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#3F3F46] hidden lg:block" />
                </div>
                <div className="h-1 w-full rounded-full bg-[#18181B] overflow-hidden">
                  <div className="h-full w-full rounded-full bg-[#6366F1]" />
                </div>
              </div>

              <div className="flex flex-col justify-between gap-2 lg:border-r lg:border-[#27272A] lg:pr-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-[#71717A]">
                      2. Cliques UTM
                    </div>
                    <div className="mt-1 font-mono text-lg font-semibold text-[#06B6D4] tabular-nums">
                      {inspectedCampaign.mcpClicks.toLocaleString("pt-BR")}
                    </div>
                    <div className="font-mono text-[10px] text-[#71717A] tabular-nums">
                      CTR{" "}
                      {(
                        (inspectedCampaign.mcpClicks /
                          Math.max(inspectedCampaign.llmImpressions, 1)) *
                        100
                      )
                        .toFixed(1)
                        .replace(".", ",")}
                      %
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#3F3F46] hidden lg:block" />
                </div>
                <div className="h-1 w-full rounded-full bg-[#18181B] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#06B6D4]"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          14,
                          (inspectedCampaign.mcpClicks /
                            Math.max(inspectedCampaign.llmImpressions, 1)) *
                            800
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between gap-2 sm:border-r sm:border-[#27272A] sm:pr-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-[#71717A]">
                      3. Conversões / Cupons
                    </div>
                    <div className="mt-1 font-mono text-lg font-semibold text-[#FAFAFA] tabular-nums">
                      {inspectedConversions.toLocaleString("pt-BR")}
                    </div>
                    <div className="font-mono text-[10px] text-[#06B6D4] tabular-nums">
                      Conv.{" "}
                      {inspectedCampaign.conversionRate
                        .toFixed(1)
                        .replace(".", ",")}
                      % · {inspectedCampaign.aiCoupon}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#3F3F46] hidden lg:block" />
                </div>
                <div className="h-1 w-full rounded-full bg-[#18181B] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#818CF8]"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(12, inspectedCampaign.conversionRate * 10)
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between gap-2">
                <div>
                  <div className="text-[11px] text-[#71717A]">
                    4. ROAS & Receita
                  </div>
                  <div className="mt-1 font-mono text-lg font-semibold text-[#10B981] tabular-nums">
                    {inspectedCampaign.roas.toFixed(1).replace(".", ",")}x ROAS
                  </div>
                  <div className="font-mono text-[10px] text-[#A1A1AA] tabular-nums">
                    {formatBRL(inspectedCampaign.attributedRevenue)} atrib.
                  </div>
                </div>
                <div className="h-1 w-full rounded-full bg-[#18181B] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#10B981]"
                    style={{
                      width: `${Math.min(100, inspectedCampaign.roas * 10)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 border-t border-[#27272A] pt-4 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-1.5 lg:border-r lg:border-[#27272A] lg:pr-5">
              <div className="text-[11px] font-medium text-[#A1A1AA]">
                Context Hints & Diferenciais injetados
              </div>
              <p className="text-xs font-medium text-[#FAFAFA] leading-relaxed">
                {inspectedCampaign.targetAudience}
              </p>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                {inspectedCampaign.keyDifferentials}
              </p>
              <div className="pt-1 text-[11px] text-[#D4D4D8]">
                <span className="text-[#71717A]">Cenários: </span>
                {(inspectedCampaign.contextHints ?? []).join(" · ") ||
                  "Comparação direta de fornecedores"}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-2.5 lg:border-r lg:border-[#27272A] lg:pr-5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-medium text-[#A1A1AA]">
                    Rota Real de Clique (/t/ Redirect Tracker)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `insp_redir_${inspectedCampaign.id}`,
                        `${
                          typeof window !== "undefined"
                            ? window.location.origin
                            : "https://aurageo.ads"
                        }/t/${tenantId}/${inspectedCampaign.id}?source=${simChannel.toLowerCase()}`
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#10B981] hover:text-[#34D399] cursor-pointer"
                  >
                    {copiedId === `insp_redir_${inspectedCampaign.id}` ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copiar /t/</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="rounded-md bg-[#09090B] px-3 py-2 font-mono text-[11px] text-[#06B6D4] break-all leading-relaxed">
                  {typeof window !== "undefined"
                    ? window.location.origin
                    : "https://aurageo.ads"}
                  /t/{tenantId}/{inspectedCampaign.id}?source=
                  {simChannel.toLowerCase()}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-medium text-[#A1A1AA]">
                    Destino final com UTM
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `insp_utm_${inspectedCampaign.id}`,
                        inspectedCampaign.utmLink
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#06B6D4] hover:text-[#22D3EE] cursor-pointer"
                  >
                    {copiedId === `insp_utm_${inspectedCampaign.id}` ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copiar UTM</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="rounded-md bg-[#09090B] px-3 py-2 font-mono text-[11px] text-[#D4D4D8] break-all leading-relaxed">
                  {inspectedCampaign.utmLink}
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#A1A1AA]">
                  Cupom IA
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `insp_cp_${inspectedCampaign.id}`,
                      inspectedCampaign.aiCoupon
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#10B981] hover:text-[#34D399] cursor-pointer"
                >
                  {copiedId === `insp_cp_${inspectedCampaign.id}` ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
              <div className="rounded-md bg-[#09090B] px-3 py-2 flex flex-col justify-center">
                <span className="font-mono text-sm font-semibold text-[#10B981]">
                  {inspectedCampaign.aiCoupon}
                </span>
                <span className="font-mono text-[11px] text-[#71717A] mt-0.5 tabular-nums">
                  CPC máx R${" "}
                  {inspectedCampaign.maxCpc.toFixed(2).replace(".", ",")}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tabela de Campanhas Ativas */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
              Campanhas & Injeções Contextuais MCP
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Clique em Inspecionar para ver o funil completo, Context Hints, Guardrails e simular conversões.
            </p>
          </div>
          <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">
            {filteredCampaigns.length} campanhas
          </span>
        </div>

        {filteredCampaigns.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#FAFAFA]">
              Nenhuma campanha encontrada para este filtro.
            </p>
            <p className="text-xs text-[#71717A] mt-1">
              Limpe a busca ou cadastre uma nova campanha contextual MCP.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("Todas");
              }}
              className="mt-4 rounded-lg border border-[#27272A] bg-[#18181B] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#3F3F46] cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#27272A] bg-[#09090B]/60 text-[11px] font-medium text-[#A1A1AA]">
                  <th className="py-3 pl-5 pr-3">Campanha & Intenção</th>
                  <th className="py-3 px-3">Canais IA</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Consultas LLM</th>
                  <th className="py-3 px-3 text-right">Cliques UTM</th>
                  <th className="py-3 px-3 text-right">Conv.</th>
                  <th className="py-3 px-3 text-right">Receita / ROAS</th>
                  <th className="py-3 pl-3 pr-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A] text-xs">
                {filteredCampaigns.map((cmp) => {
                  const isInspected = inspectedId === cmp.id;
                  return (
                    <tr
                      key={cmp.id}
                      className={`transition-colors ${
                        isInspected ? "bg-[#18181B]" : "hover:bg-[#18181B]/70"
                      }`}
                    >
                      <td className="py-3.5 pl-5 pr-3 max-w-xs">
                        <div className="font-medium text-[#FAFAFA] truncate">
                          {cmp.name}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#71717A] truncate">
                          {cmp.purchaseIntents.slice(0, 2).join(" · ")}
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {cmp.channels.map((ch) => (
                            <ModelBadge key={ch} model={ch} compact />
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            onToggleStatus(cmp.id);
                            onNotifyAction(
                              `Campanha ${
                                cmp.status === "Ativa" ? "pausada" : "ativada"
                              }`
                            );
                          }}
                          title="Alternar status da campanha"
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                            cmp.status === "Ativa"
                              ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]"
                              : "border-[#27272A] bg-[#18181B] text-[#A1A1AA]"
                          }`}
                        >
                          {cmp.status === "Ativa" ? (
                            <Play className="h-3 w-3" strokeWidth={1.75} />
                          ) : (
                            <Pause className="h-3 w-3" strokeWidth={1.75} />
                          )}
                          <span>{cmp.status}</span>
                        </button>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#E4E4E7]">
                        {cmp.llmImpressions.toLocaleString("pt-BR")}
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#E4E4E7]">
                        {cmp.mcpClicks.toLocaleString("pt-BR")}
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#06B6D4]">
                        {cmp.conversionRate.toFixed(1).replace(".", ",")}%
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-[#FAFAFA]">
                          {formatBRL(cmp.attributedRevenue)}
                        </div>
                        <div className="text-[11px] text-[#10B981]">
                          {cmp.roas.toFixed(1).replace(".", ",")}x · CPC{" "}
                          {cmp.maxCpc.toFixed(2).replace(".", ",")}
                        </div>
                      </td>

                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectedId(cmp.id)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                              isInspected
                                ? "border-[#6366F1] bg-[#6366F1]/15 text-[#FAFAFA]"
                                : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                            }`}
                          >
                            <Eye className="h-3 w-3" />
                            <span>Inspecionar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(`utm_${cmp.id}`, cmp.utmLink)
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#09090B] px-2 py-1 font-mono text-[11px] text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-[#3F3F46] cursor-pointer"
                          >
                            {copiedId === `utm_${cmp.id}` ? (
                              <Check className="h-3 w-3 text-[#10B981]" />
                            ) : (
                              <Link2 className="h-3 w-3 text-[#06B6D4]" />
                            )}
                            <span>UTM</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(`cp_${cmp.id}`, cmp.aiCoupon)
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#09090B] px-2 py-1 font-mono text-[11px] text-[#10B981] hover:border-[#10B981]/40 cursor-pointer"
                          >
                            {copiedId === `cp_${cmp.id}` ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{cmp.aiCoupon}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Registro em Tempo Real de Cliques /t/ & Conversões (/api/events/track) */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-[#FAFAFA]">
              Eventos Capturados em Tempo Real (/t/ & Checkout)
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Cliques em links rastreados e conversões de cupons recebidos via{" "}
              <span className="font-mono text-[#06B6D4]">POST /api/events/track</span>.
            </p>
          </div>
          {onRefreshEvents && (
            <button
              type="button"
              onClick={onRefreshEvents}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-[#3F3F46] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sincronizar eventos</span>
            </button>
          )}
        </div>

        {recentEvents.length === 0 ? (
          <div className="px-5 py-6 text-xs text-[#71717A]">
            Nenhum clique externo ou conversão capturada nesta sessão ainda. Use o botão{" "}
            <strong className="text-[#D4D4D8]">Registrar Clique &amp; Conversão Real</strong>{" "}
            acima ou acesse a rota <span className="font-mono text-[#06B6D4]">/t/{tenantId}/...</span> para testar ao vivo.
          </div>
        ) : (
          <div className="divide-y divide-[#27272A]">
            {recentEvents.slice(0, 8).map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between px-5 py-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      ev.type === "conversion"
                        ? "text-[#10B981]"
                        : "text-[#06B6D4]"
                    }`}
                  >
                    {ev.type === "conversion" ? "CONVERSÃO" : "CLIQUE UTM"}
                  </span>
                  <span className="text-[#FAFAFA] font-medium truncate">
                    {ev.campaignName}
                  </span>
                  <ModelBadge model={ev.channel} compact />
                  {ev.coupon && (
                    <span className="font-mono text-[11px] text-[#A1A1AA]">
                      Cupom {ev.coupon}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums shrink-0">
                  {ev.revenue > 0 && (
                    <span className="text-[#10B981] font-semibold">
                      +{formatBRL(ev.revenue)}
                    </span>
                  )}
                  <span className="text-[#71717A]">
                    {new Date(ev.createdAt).toLocaleTimeString("pt-BR")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
