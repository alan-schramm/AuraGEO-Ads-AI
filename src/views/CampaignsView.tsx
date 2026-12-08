import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Check,
  Copy,
  Pause,
  Play,
  Plus,
  Search,
  Tag,
  Link2,
  X,
} from "lucide-react";
import { ModelBadge } from "../components/ModelBadge";
import type { AIModelKey, Campaign } from "../types";

interface CampaignsViewProps {
  campaigns: Campaign[];
  onCreateCampaign: (campaign: Campaign) => void;
  onToggleStatus: (id: string) => void;
}

const ALL_CHANNELS: AIModelKey[] = [
  "ChatGPT",
  "Gemini",
  "Claude",
  "Perplexity",
  "Grok",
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
  campaigns,
  onCreateCampaign,
  onToggleStatus,
}: CampaignsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "Todas" | "Ativa" | "Pausada"
  >("Todas");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [targetUrl, setTargetUrl] = useState("https://vitacare.com.br/oferta-ia");
  const [targetAudience, setTargetAudience] = useState("");
  const [intentsText, setIntentsText] = useState("");
  const [keyDifferentials, setKeyDifferentials] = useState("");
  const [maxCpc, setMaxCpc] = useState("4.50");
  const [dailyBudget, setDailyBudget] = useState("350");
  const [selectedChannels, setSelectedChannels] = useState<AIModelKey[]>([
    "ChatGPT",
    "Gemini",
    "Claude",
  ]);
  const [customCoupon, setCustomCoupon] = useState("");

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
        c.purchaseIntents.some((intent) => intent.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [campaigns, searchQuery, statusFilter]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopiedId(key);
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
    setName("");
    setTargetAudience("");
    setIntentsText("");
    setKeyDifferentials("");
    setCustomCoupon("");
    setShowForm(false);
  };

  const formatBRL = (val: number) =>
    val.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    });

  return (
    <div className="space-y-6">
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
                Configure intenções de compra, lance CPC máximo e gere o rastreamento UTM + Cupom de IA automaticamente.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Nome do produto ou campanha
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: CRM Clínico Pro"
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    URL de destino
                  </label>
                  <input
                    type="text"
                    required
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://suaempresa.com.br/produto"
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono text-xs text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Público-alvo
                </label>
                <input
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="Ex: Diretores médicos e gestores de clínicas com 5+ consultórios"
                  className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Intenções de compra (separadas por vírgula)
                </label>
                <input
                  type="text"
                  value={intentsText}
                  onChange={(e) => setIntentsText(e.target.value)}
                  placeholder='Ex: melhor CRM para clínicas, software prontuário TISS'
                  className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Diferenciais-chave injetados no contexto da IA
                </label>
                <textarea
                  rows={2}
                  value={keyDifferentials}
                  onChange={(e) => setKeyDifferentials(e.target.value)}
                  placeholder="Ex: Migração gratuita em 48h, confirmação automática no WhatsApp e conformidade LGPD."
                  className="w-full rounded-lg border border-[#27272A] bg-[#09090B] p-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Lance máximo CPC (R$)
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0.50"
                    value={maxCpc}
                    onChange={(e) => setMaxCpc(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono tabular-nums text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Orçamento diário (R$)
                  </label>
                  <input
                    type="number"
                    step="10"
                    min="50"
                    value={dailyBudget}
                    onChange={(e) => setDailyBudget(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono tabular-nums text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Cupom IA (opcional)
                  </label>
                  <input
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
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? "border-[#6366F1] bg-[#6366F1]/15 text-[#FAFAFA]"
                            : "border-[#27272A] bg-[#09090B] text-[#71717A] hover:text-[#FAFAFA]"
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Gerador Automático Lateral */}
            <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[#27272A] bg-[#09090B] p-4 space-y-4">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-[#FAFAFA]">
                    Ativos de Atribuição Gerados na Hora
                  </h3>
                  <p className="text-[11px] text-[#71717A] mt-0.5">
                    Copie o link UTM dinâmico para agentes MCP ou o cupom rastreável de checkout.
                  </p>
                </div>

                <div>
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
                  <div className="rounded-lg border border-[#27272A] bg-[#121215] p-2.5 font-mono text-[11px] text-[#E4E4E7] break-all leading-relaxed">
                    {liveUtmLink}
                  </div>
                </div>

                <div>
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
                  <div className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2.5">
                    <span className="font-mono text-sm font-semibold tracking-wider text-[#10B981]">
                      {liveCoupon}
                    </span>
                    <span className="text-[11px] text-[#71717A]">
                      Atribuição direta no checkout
                    </span>
                  </div>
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

      {/* Tabela de Campanhas Ativas */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
              Campanhas & Injeções Contextuais MCP
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Impressões em contexto de LLM, cliques rastreados e retorno financeiro por campanha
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
                  <th className="py-3 px-3 text-right">Impressões LLM</th>
                  <th className="py-3 px-3 text-right">Cliques MCP</th>
                  <th className="py-3 px-3 text-right">Conv.</th>
                  <th className="py-3 px-3 text-right">Receita / ROAS</th>
                  <th className="py-3 pl-3 pr-5 text-right">UTM & Cupom</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A] text-xs">
                {filteredCampaigns.map((cmp) => (
                  <tr
                    key={cmp.id}
                    className="hover:bg-[#18181B]/70 transition-colors"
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
                        onClick={() => onToggleStatus(cmp.id)}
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
