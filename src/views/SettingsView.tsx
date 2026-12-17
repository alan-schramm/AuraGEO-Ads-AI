import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  Check,
  KeyRound,
  Loader2,
  Play,
  RefreshCw,
  Save,
} from "lucide-react";
import { CodeTerminal } from "../components/CodeTerminal";
import type { Campaign, TrackingEvent, WorkspaceProfile } from "../types";

interface SettingsViewProps {
  workspace: WorkspaceProfile;
  campaigns?: Campaign[];
  onUpdateWorkspace: (patch: Partial<WorkspaceProfile>) => void;
  onRegenerateApiKey: () => void;
  onWebhookRecorded?: (payload: {
    campaign: Campaign;
    event: TrackingEvent;
  }) => void;
  onNotifyAction: (message: string) => void;
}

export function SettingsView({
  workspace,
  campaigns = [],
  onUpdateWorkspace,
  onRegenerateApiKey,
  onWebhookRecorded,
  onNotifyAction,
}: SettingsViewProps) {
  const [brandName, setBrandName] = useState(workspace.brandName);
  const [brandDomain, setBrandDomain] = useState(workspace.brandDomain);
  const [sector, setSector] = useState(workspace.sector);
  const [competitorsText, setCompetitorsText] = useState(
    workspace.competitors.join(", ")
  );
  const [savedFlag, setSavedFlag] = useState(false);

  const defaultCoupon = campaigns[0]?.aiCoupon || "GEMINI15";
  const [testCoupon, setTestCoupon] = useState(defaultCoupon);
  const [testRevenue, setTestRevenue] = useState("590");
  const [testSource, setTestSource] = useState("gemini");
  const [webhookLoading, setWebhookLoading] = useState(false);
  const [webhookResult, setWebhookResult] = useState<string | null>(null);
  const [webhookError, setWebhookError] = useState<string | null>(null);

  useEffect(() => {
    setBrandName(workspace.brandName);
    setBrandDomain(workspace.brandDomain);
    setSector(workspace.sector);
    setCompetitorsText(workspace.competitors.join(", "));
    setWebhookResult(null);
    setWebhookError(null);
  }, [workspace]);

  useEffect(() => {
    if (campaigns[0]?.aiCoupon) {
      setTestCoupon(campaigns[0].aiCoupon);
    }
  }, [campaigns]);

  const cleanDomain = brandDomain
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://aurageo.ads";

  const attributionScript = `<!-- AuraGEO Checkout & UTM Live Listener -->
<script>
  (function () {
    var ENDPOINT = "${origin}/api/events/track";
    var TENANT_ID = "${workspace.id}";
    var params = new URLSearchParams(window.location.search);
    var source = params.get("utm_source");
    var medium = params.get("utm_medium") || "";
    var campaignId = params.get("utm_content") || "";

    if (source && medium.indexOf("mcp") !== -1) {
      localStorage.setItem("aurageo_attribution", JSON.stringify({
        source: source,
        medium: medium,
        campaignId: campaignId,
        capturedAt: new Date().toISOString()
      }));
    }

    window.AuraGEO = {
      trackConversion: function (opts) {
        var saved = {};
        try { saved = JSON.parse(localStorage.getItem("aurageo_attribution") || "{}"); } catch (e) {}
        return fetch(ENDPOINT, {
          method: "POST",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenantId: TENANT_ID,
            eventType: "conversion",
            source: (opts && opts.source) || saved.source || "gemini",
            campaignId: (opts && opts.campaignId) || saved.campaignId || undefined,
            coupon: opts && opts.coupon ? opts.coupon : undefined,
            revenue: Number((opts && opts.revenue) || 0),
            orderId: (opts && opts.orderId) || ("ord_" + Date.now())
          })
        }).then(function (r) { return r.json(); });
      }
    };
  })();
</script>`;

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!brandName.trim() || !cleanDomain) return;

    const competitors = competitorsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    onUpdateWorkspace({
      brandName: brandName.trim(),
      brandDomain: cleanDomain,
      sector: sector.trim() || "SaaS B2B",
      competitors: competitors.length > 0 ? competitors : workspace.competitors,
    });

    setSavedFlag(true);
    onNotifyAction("Configurações da conta atualizadas");
    setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleTriggerWebhookTest = async () => {
    if (webhookLoading) return;
    setWebhookLoading(true);
    setWebhookError(null);
    setWebhookResult(null);

    try {
      const res = await fetch("/api/events/track", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${workspace.mcpApiKey}`,
        },
        body: JSON.stringify({
          tenantId: workspace.id,
          eventType: "conversion",
          coupon: testCoupon.trim().toUpperCase() || undefined,
          source: testSource,
          revenue: Math.max(1, Number(testRevenue) || 590),
          orderId: `chk_${Date.now().toString().slice(-6)}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(
          data.error || "Não foi possível registrar o evento no checkout."
        );
      }
      setWebhookResult(
        `Evento ${data.event.id} atribuído à campanha "${data.campaign.name}" (+R$ ${data.event.revenue} · ROAS ${data.campaign.roas}x).`
      );
      onWebhookRecorded?.({ campaign: data.campaign, event: data.event });
      onNotifyAction("Conversão registrada em /api/events/track");
    } catch (err) {
      setWebhookError(
        err instanceof Error
          ? err.message
          : "Falha ao disparar evento de checkout."
      );
    } finally {
      setWebhookLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] pb-4">
          <div>
            <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
              Perfil da Marca & Parâmetros de Atribuição
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Estes dados alimentam automaticamente os prompts da Auditoria, o gerador de llms.txt e as respostas do servidor MCP.
            </p>
          </div>
          <div className="font-mono text-xs text-[#A1A1AA] tabular-nums">
            Plano {workspace.plan} · {workspace.auditsUsed}/{workspace.monthlyAuditLimit} auditorias
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="settings-brand-name"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Nome da marca
              </label>
              <input
                id="settings-brand-name"
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label
                htmlFor="settings-brand-domain"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Domínio oficial
              </label>
              <input
                id="settings-brand-domain"
                type="text"
                required
                value={brandDomain}
                onChange={(e) => setBrandDomain(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label
                htmlFor="settings-sector"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Setor / Vertical de atuação
              </label>
              <input
                id="settings-sector"
                type="text"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label
                htmlFor="settings-competitors"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Concorrentes monitorados (separados por vírgula)
              </label>
              <input
                id="settings-competitors"
                type="text"
                value={competitorsText}
                onChange={(e) => setCompetitorsText(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[#27272A] pt-4">
            <div className="flex items-center gap-3">
              <KeyRound className="h-4 w-4 text-[#06B6D4] shrink-0" strokeWidth={1.5} />
              <div>
                <div className="text-[11px] text-[#71717A]">Chave de API MCP</div>
                <div className="font-mono text-xs text-[#FAFAFA]">
                  {workspace.mcpApiKey}
                </div>
              </div>
              <button
                type="button"
                onClick={onRegenerateApiKey}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[#27272A] bg-[#09090B] px-2.5 text-[11px] font-medium text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Gerar nova</span>
              </button>
            </div>

            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-5 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {savedFlag ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Alterações salvas</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" strokeWidth={1.75} />
                  <span>Salvar Configurações</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-[#27272A] pb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#FAFAFA]">
              Script de Atribuição no Checkout (POST /api/events/track)
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Captura o <span className="font-mono text-[#06B6D4]">utm_source</span> de visitas vindas das IAs e envia vendas/cupons diretamente para <span className="font-mono text-[#FAFAFA]">POST /api/events/track</span>.
            </p>
          </div>
        </div>

        <CodeTerminal
          filename="aurageo-attribution.html"
          languageLabel="HTML · Checkout Listener (window.AuraGEO)"
          code={attributionScript}
          mimeType="text/html;charset=utf-8"
          maxHeightClass="max-h-[280px]"
          onCopy={onNotifyAction}
          onDownload={onNotifyAction}
        />

        {/* Disparador Real de Evento de Checkout */}
        <div className="border-t border-[#27272A] pt-4 space-y-3">
          <div className="text-xs font-medium text-[#FAFAFA]">
            Testar Captura Real de Conversão no Checkout
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
            <div>
              <label
                htmlFor="webhook-coupon"
                className="block text-[11px] text-[#A1A1AA] mb-1"
              >
                Cupom aplicado
              </label>
              <input
                id="webhook-coupon"
                type="text"
                value={testCoupon}
                onChange={(e) => setTestCoupon(e.target.value)}
                placeholder="GEMINI15"
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono uppercase text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label
                htmlFor="webhook-source"
                className="block text-[11px] text-[#A1A1AA] mb-1"
              >
                Origem UTM
              </label>
              <select
                id="webhook-source"
                value={testSource}
                onChange={(e) => setTestSource(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              >
                <option value="gemini">gemini</option>
                <option value="chatgpt">chatgpt</option>
                <option value="claude">claude</option>
                <option value="perplexity">perplexity</option>
                <option value="grok">grok</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="webhook-revenue"
                className="block text-[11px] text-[#A1A1AA] mb-1"
              >
                Valor do pedido (R$)
              </label>
              <input
                id="webhook-revenue"
                type="number"
                min="1"
                value={testRevenue}
                onChange={(e) => setTestRevenue(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono tabular-nums text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <button
              type="button"
              onClick={handleTriggerWebhookTest}
              disabled={webhookLoading || campaigns.length === 0}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-4 text-xs font-semibold text-[#10B981] hover:bg-[#10B981]/20 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {webhookLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Enviando...</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Disparar Webhook Real</span>
                </>
              )}
            </button>
          </div>

          {webhookError && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
              <span>{webhookError}</span>
            </div>
          )}

          {webhookResult && (
            <div className="rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-2 font-mono text-[11px] text-[#10B981]">
              {webhookResult}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
