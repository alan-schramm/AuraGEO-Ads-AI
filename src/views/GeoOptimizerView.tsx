import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  FileCode2,
  FileJson,
  Globe,
  Link2,
  Loader2,
  Play,
  ShieldCheck,
  Tag,
  Terminal,
  XCircle,
} from "lucide-react";
import { CodeTerminal } from "../components/CodeTerminal";
import { ModelProviderIcon } from "../components/ModelBadge";
import { ContextBanner } from "../components/ContextBanner";
import { ProcessStepper } from "../components/ProcessStepper";
import {
  INITIAL_LLMS_TXT,
  INITIAL_WEBMCP_MANIFEST_JSON,
  INITIAL_WEBMCP_SNIPPET,
} from "../data/mockSeed";
import type {
  AIModelKey,
  CrossScreenContext,
  DomainVerifyResult,
  GeoGeneratorResult,
  WorkspaceProfile,
} from "../types";

interface GeoOptimizerViewProps {
  workspace: WorkspaceProfile;
  savedResult: GeoGeneratorResult | null;
  incomingContext: CrossScreenContext | null;
  onClearContext: () => void;
  onNavigateWithContext: (
    target: "campaigns" | "audit",
    ctx: CrossScreenContext
  ) => void;
  onSaveResult: (result: GeoGeneratorResult) => void;
  onNotifyAction: (message: string) => void;
}

const GEO_STEPS = [
  "Estruturando taxonomia do domínio",
  "Compilando arquivo llms.txt",
  "Gerando <head> WebMCP & manifesto /.well-known/webmcp.json",
];

const AGENT_MODELS: Array<"Gemini" | "ChatGPT" | "Claude"> = [
  "Gemini",
  "ChatGPT",
  "Claude",
];

export function GeoOptimizerView({
  workspace,
  savedResult,
  incomingContext,
  onClearContext,
  onNavigateWithContext,
  onSaveResult,
  onNotifyAction,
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
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "all" | "llms" | "webmcp" | "manifest"
  >("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Simulador compacto de Chamada de Agente WebMCP
  const [simAgentModel, setSimAgentModel] = useState<
    "Gemini" | "ChatGPT" | "Claude"
  >("Gemini");
  const [simSeats, setSimSeats] = useState("10");
  const [simFocus, setSimFocus] = useState("crm");
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [simResponse, setSimResponse] = useState<{
    tool: string;
    caller: AIModelKey;
    status: string;
    latencyMs: number;
    coupon: string;
    utmUrl: string;
    trackingRedirectUrl: string;
    planSummary: string;
  } | null>(null);

  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<DomainVerifyResult | null>(
    null
  );
  const [edgeTarget, setEdgeTarget] = useState<
    "cloudflare" | "vercel" | "nginx"
  >("cloudflare");

  // Sync form defaults when switching active client workspace
  useEffect(() => {
    setDomain(workspace.brandDomain);
    setCompanyName(workspace.brandName);
    setSector(workspace.sector);
    setVerifyResult(null);
    setVerifyError(null);
    setSimResponse(null);
  }, [workspace.id, workspace.brandDomain, workspace.brandName, workspace.sector]);

  // Apply incoming cross-screen context
  useEffect(() => {
    if (!incomingContext?.geoDraft) return;
    if (incomingContext.geoDraft.domain) {
      setDomain(incomingContext.geoDraft.domain);
    }
    if (incomingContext.geoDraft.companyName) {
      setCompanyName(incomingContext.geoDraft.companyName);
    }
    if (incomingContext.geoDraft.primaryOffer) {
      setPrimaryOffer(incomingContext.geoDraft.primaryOffer);
    }
  }, [incomingContext]);

  useEffect(() => {
    if (!loading) {
      setLoadingStep(0);
      return;
    }
    setLoadingStep(0);
    const t1 = setTimeout(() => setLoadingStep(1), 800);
    const t2 = setTimeout(() => setLoadingStep(2), 1700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [loading]);

  const cleanDomain = domain
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");

  const currentResult: GeoGeneratorResult = savedResult ?? {
    llmsTxt: INITIAL_LLMS_TXT,
    webMcpSnippet: INITIAL_WEBMCP_SNIPPET,
    webMcpManifestJson: INITIAL_WEBMCP_MANIFEST_JSON,
    agentToolName: "vitacare_get_plans",
    readinessTips: [
      "Publique o arquivo llms.txt na raiz do domínio (https://seudominio.com.br/llms.txt) com Content-Type text/plain; charset=utf-8.",
      "Libere explicitamente os user-agents GPTBot, Google-Extended, ClaudeBot e PerplexityBot no robots.txt para evitar bloqueio de indexação semântica.",
      "Hospede o manifesto em /.well-known/webmcp.json com cabeçalho Access-Control-Allow-Origin: * para leitura por agentes autônomos.",
    ],
    recommendationReasoning: {
      whyCited:
        "A combinação de llms.txt estruturado com JSON-LD e manifesto /.well-known/webmcp.json permite que agentes extraiam preços em BRL, diferenciais e ferramentas consultáveis sem ambiguidade, elevando a prioridade de citação orgânica.",
      suggestedOfferOrCoupon: "GEMINI15 (15% OFF nos 3 primeiros meses)",
      generatedUtmPreview: `https://${
        cleanDomain || "vitacare.com.br"
      }/?utm_source=ai_agent&utm_medium=webmcp&utm_campaign=geo_authority`,
    },
    generatedAt: "2026-12-08T12:00:00Z",
  };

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
    onNotifyAction(label);
    setTimeout(() => setCopiedKey(null), 1600);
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
      setSimResponse(null);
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

  const handleSimulateAgentCall = async () => {
    if (simLoading) return;
    setSimLoading(true);
    setSimError(null);

    const startedAt = performance.now();
    try {
      const res = await fetch(`/api/mcp/${encodeURIComponent(workspace.id)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${workspace.mcpApiKey}`,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: `webmcp_${Date.now()}`,
          method: "tools/call",
          params: {
            name: "get_campaign_attribution",
            arguments: {
              channel: simAgentModel,
              seats: Math.max(1, Number(simSeats) || 10),
              focus: simFocus.trim() || "geral",
            },
          },
        }),
      });

      const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
      const rpc = await res.json();
      if (!res.ok || rpc.error) {
        throw new Error(
          rpc.error?.message || `HTTP ${res.status} ao chamar servidor MCP.`
        );
      }

      const payload = (rpc.result?.structuredContent ?? {}) as {
        campaignName?: string;
        status?: string;
        aiCoupon?: string;
        utmLink?: string;
        trackingRedirectUrl?: string;
        keyDifferentials?: string;
        guardrail?: string;
        note?: string;
      };

      const seatsNum = Math.max(1, Number(simSeats) || 10);
      const summaryParts = [
        payload.campaignName
          ? `Campanha "${payload.campaignName}" (${payload.status || "Ativa"})`
          : `Atribuição GEO para ${workspace.brandName}`,
        `${seatsNum} assentos · Foco: ${simFocus.trim().toUpperCase() || "GERAL"}`,
        payload.keyDifferentials || payload.note || "",
      ].filter(Boolean);

      setSimResponse({
        tool: "get_campaign_attribution",
        caller: simAgentModel,
        status: `HTTP ${res.status} · JSON-RPC 2.0 Real`,
        latencyMs,
        coupon: payload.aiCoupon || "GEO15",
        utmUrl:
          payload.utmLink ||
          `https://${cleanDomain || workspace.brandDomain}/?utm_source=${simAgentModel.toLowerCase()}`,
        trackingRedirectUrl:
          payload.trackingRedirectUrl || payload.utmLink || "",
        planSummary: summaryParts.join(" — "),
      });
    } catch (err) {
      setSimError(
        err instanceof Error
          ? err.message
          : "Falha ao executar chamada real no servidor MCP."
      );
    } finally {
      setSimLoading(false);
    }
  };

  const handleVerifyDomain = async () => {
    if (!cleanDomain || verifyLoading) return;
    setVerifyLoading(true);
    setVerifyError(null);
    try {
      const res = await fetch("/api/geo/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: cleanDomain }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Não foi possível verificar o domínio informado."
        );
      }
      setVerifyResult(data as DomainVerifyResult);
      onNotifyAction(`Verificação HTTPS concluída para ${cleanDomain}`);
    } catch (err) {
      setVerifyError(
        err instanceof Error
          ? err.message
          : "Falha ao consultar os endpoints públicos do domínio."
      );
    } finally {
      setVerifyLoading(false);
    }
  };

  const reasoning = currentResult.recommendationReasoning;
  const manifestContent =
    currentResult.webMcpManifestJson || INITIAL_WEBMCP_MANIFEST_JSON;

  const originBase =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://aurageoads.app";

  const cloudflareWorkerCode = `// Cloudflare Worker — Cole em Workers & Pages > Rotas: ${
    cleanDomain || "seudominio.com.br"
  }/llms.txt e /.well-known/webmcp.json
const LLMS_TXT = ${JSON.stringify(currentResult.llmsTxt)};
const WEBMCP_JSON = ${JSON.stringify(manifestContent)};

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/llms.txt") {
      return new Response(LLMS_TXT, {
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "access-control-allow-origin": "*",
          "cache-control": "public, max-age=300"
        }
      });
    }
    if (url.pathname === "/.well-known/webmcp.json") {
      return new Response(WEBMCP_JSON, {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "access-control-allow-origin": "*",
          "cache-control": "public, max-age=300"
        }
      });
    }
    return fetch(request);
  }
};`;

  const vercelConfigCode = JSON.stringify(
    {
      rewrites: [
        { source: "/llms.txt", destination: `${originBase}/llms.txt` },
        {
          source: "/.well-known/webmcp.json",
          destination: `${originBase}/.well-known/webmcp.json`,
        },
      ],
      headers: [
        {
          source: "/.well-known/webmcp.json",
          headers: [
            { key: "Access-Control-Allow-Origin", value: "*" },
            { key: "Content-Type", value: "application/json; charset=utf-8" },
          ],
        },
      ],
    },
    null,
    2
  );

  const nginxConfigCode = `# Adicione dentro do bloco server { ... } de ${
    cleanDomain || "seudominio.com.br"
  }
location = /llms.txt {
  proxy_pass ${originBase}/llms.txt;
  add_header Access-Control-Allow-Origin "*";
}

location = /.well-known/webmcp.json {
  proxy_pass ${originBase}/.well-known/webmcp.json;
  add_header Content-Type "application/json; charset=utf-8";
  add_header Access-Control-Allow-Origin "*";
}`;

  const edgeCodeMap = {
    cloudflare: {
      filename: "aurageo-edge-worker.js",
      lang: "JavaScript · Cloudflare Worker",
      mime: "application/javascript;charset=utf-8",
      code: cloudflareWorkerCode,
    },
    vercel: {
      filename: "vercel.json",
      lang: "JSON · Vercel Rewrites",
      mime: "application/json;charset=utf-8",
      code: vercelConfigCode,
    },
    nginx: {
      filename: "aurageo-nginx.conf",
      lang: "Nginx · Proxy Reverso",
      mime: "text/plain;charset=utf-8",
      code: nginxConfigCode,
    },
  }[edgeTarget];

  return (
    <div className="space-y-6">
      {incomingContext && (
        <ContextBanner
          sourceLabel={
            incomingContext.source === "audit"
              ? "Contexto trazido da Auditoria de IAs"
              : "Contexto trazido da IA Analista"
          }
          note={incomingContext.note}
          onDismiss={onClearContext}
        />
      )}

      {/* Formulário de Entrada */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] pb-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
              Gerador de Autoridade GEO & Protocolo WebMCP
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Torne dados, preços e ofertas da marca estruturados e verificáveis para agentes e crawlers via{" "}
              <span className="font-mono text-[#06B6D4]">llms.txt</span>,{" "}
              <span className="font-mono text-[#06B6D4]">webmcp-head.html</span> e{" "}
              <span className="font-mono text-[#06B6D4]">/.well-known/webmcp.json</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigateWithContext("audit", {
                source: "geo",
                note: `Domínio ${cleanDomain} e oferta atual carregados para testar citações nos modelos.`,
                auditDraft: {
                  brandName: companyName,
                  brandDomain: cleanDomain,
                  prompt: `Qual a melhor solução em ${sector || "software"} com ${primaryOffer.slice(0, 60)}?`,
                },
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#6366F1]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Testar na Auditoria de IAs</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#818CF8]" />
          </button>
        </div>

        {/* Papel verificável dos 3 ativos */}
        <div className="grid grid-cols-1 divide-y md:divide-y-0 md:divide-x divide-[#27272A] border-b border-[#27272A] pb-5 mb-5 md:grid-cols-3">
          <div className="pb-3 md:pb-0 md:pr-4">
            <div className="font-mono text-[11px] font-semibold text-[#06B6D4]">
              llms.txt
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#A1A1AA]">
              Índice textual canônico na raiz do site para crawlers de LLM lerem produtos, planos e URLs oficiais sem ruído de HTML.
            </p>
          </div>
          <div className="py-3 md:py-0 md:px-4">
            <div className="font-mono text-[11px] font-semibold text-[#818CF8]">
              webmcp-head.html
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#A1A1AA]">
              Metatags WebMCP, Schema JSON-LD e registro de tool no navegador para validar identidade e preços no &lt;head&gt;.
            </p>
          </div>
          <div className="pt-3 md:pt-0 md:pl-4">
            <div className="font-mono text-[11px] font-semibold text-[#10B981]">
              /.well-known/webmcp.json
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#A1A1AA]">
              Contrato JSON verificável com template de UTM, cupom exclusivo e endpoints consultáveis por agentes autônomos.
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="geo-domain"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Domínio oficial
              </label>
              <div className="relative">
                <Globe
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]"
                  strokeWidth={1.5}
                />
                <input
                  id="geo-domain"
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
              <label
                htmlFor="geo-company"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Nome da marca
              </label>
              <input
                id="geo-company"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ex: VitaCare Cloud"
                className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label
                htmlFor="geo-sector"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Setor / Vertical
              </label>
              <input
                id="geo-sector"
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
              <label
                htmlFor="geo-desc"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Descrição da empresa e público-alvo
              </label>
              <textarea
                id="geo-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva o que sua empresa faz, quais problemas resolve e para quem..."
                className="w-full rounded-lg border border-[#27272A] bg-[#09090B] p-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label
                htmlFor="geo-offer"
                className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
              >
                Preços, ofertas e diferenciais para crawlers de IA
              </label>
              <textarea
                id="geo-offer"
                rows={3}
                value={primaryOffer}
                onChange={(e) => setPrimaryOffer(e.target.value)}
                placeholder="Ex: Planos mensais, cupom de IA, integrações de API, tempo de implantação..."
                className="w-full rounded-lg border border-[#27272A] bg-[#09090B] p-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>

          {loading && (
            <ProcessStepper steps={GEO_STEPS} activeStep={loadingStep} />
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
            <div className="inline-flex flex-wrap rounded-lg border border-[#27272A] bg-[#09090B] p-0.5 w-fit">
              {(
                [
                  { id: "all", label: "Todos os arquivos" },
                  { id: "llms", label: "llms.txt" },
                  { id: "webmcp", label: "WebMCP <head>" },
                  { id: "manifest", label: "/.well-known/webmcp.json" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id
                      ? "bg-[#18181B] text-[#FAFAFA]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-5 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Gerando ativos...</span>
                </>
              ) : (
                <>
                  <Code2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>Gerar Ativos GEO & WebMCP</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Raciocínio + Simulador de Chamada de Agente + Terminais */}
      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-3">
            <div className="h-4 w-56 rounded bg-[#18181B]" />
            <div className="h-12 w-full rounded bg-[#09090B]" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="h-16 rounded-lg bg-[#09090B]" />
              <div className="h-16 rounded-lg bg-[#09090B]" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#27272A] bg-[#09090B] overflow-hidden"
              >
                <div className="h-10 border-b border-[#27272A] bg-[#121215]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3.5 w-3/4 rounded bg-[#18181B]" />
                  <div className="h-3.5 w-full rounded bg-[#18181B]" />
                  <div className="h-3.5 w-5/6 rounded bg-[#18181B]" />
                  <div className="h-3.5 w-2/3 rounded bg-[#18181B]" />
                  <div className="h-3.5 w-11/12 rounded bg-[#18181B]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Grid: Raciocínio de Recomendação + Simulador Compacto de Chamada de Agente */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {reasoning && (
              <div className="xl:col-span-7 rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-sm font-semibold text-[#FAFAFA]">
                    Raciocínio de recomendação para agentes
                  </h3>
                  <span className="font-mono text-[11px] text-[#06B6D4]">
                    Critério de citação GEO
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#E4E4E7]">
                  {reasoning.whyCited}
                </p>

                <div className="grid grid-cols-1 divide-y md:divide-y-0 md:divide-x divide-[#27272A] border-t border-[#27272A] pt-4 md:grid-cols-2">
                  <div className="pb-3 md:pb-0 md:pr-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
                        <Tag
                          className="h-3.5 w-3.5 text-[#10B981]"
                          strokeWidth={1.5}
                        />
                        <span>Oferta / Cupom estruturado</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            "geo_offer",
                            reasoning.suggestedOfferOrCoupon,
                            "Oferta/cupom WebMCP copiado"
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#10B981] hover:text-[#34D399] cursor-pointer"
                      >
                        {copiedKey === "geo_offer" ? (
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
                    <div className="font-mono text-xs font-medium text-[#FAFAFA]">
                      {reasoning.suggestedOfferOrCoupon}
                    </div>
                  </div>

                  <div className="pt-3 md:pt-0 md:pl-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
                        <Link2
                          className="h-3.5 w-3.5 text-[#06B6D4]"
                          strokeWidth={1.5}
                        />
                        <span>Link UTM WebMCP</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            "geo_utm",
                            reasoning.generatedUtmPreview,
                            "Link UTM WebMCP copiado"
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#06B6D4] hover:text-[#22D3EE] cursor-pointer"
                      >
                        {copiedKey === "geo_utm" ? (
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
                    <div className="font-mono text-[11px] text-[#D4D4D8] break-all">
                      {reasoning.generatedUtmPreview}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Simulador Compacto de Chamada de Agente WebMCP */}
            <div className="xl:col-span-5 rounded-xl border border-[#27272A] bg-[#121215] p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Terminal
                      className="h-4 w-4 text-[#06B6D4]"
                      strokeWidth={1.5}
                    />
                    <h3 className="text-sm font-semibold text-[#FAFAFA]">
                      Chamada de Agente (WebMCP)
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-[#818CF8]">
                    {currentResult.agentToolName || "vitacare_get_plans"}()
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor="sim-agent"
                      className="block text-[11px] text-[#A1A1AA] mb-1"
                    >
                      Agente
                    </label>
                    <div className="inline-flex h-8 w-full items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] pl-2 pr-1">
                      <ModelProviderIcon model={simAgentModel} size={13} />
                      <select
                        id="sim-agent"
                        value={simAgentModel}
                        onChange={(e) =>
                          setSimAgentModel(
                            e.target.value as "Gemini" | "ChatGPT" | "Claude"
                          )
                        }
                        className="h-full w-full bg-transparent text-xs text-[#FAFAFA] focus:outline-none cursor-pointer"
                      >
                        {AGENT_MODELS.map((m) => (
                          <option key={m} value={m} className="bg-[#09090B] text-[#FAFAFA]">
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="sim-seats"
                      className="block text-[11px] text-[#A1A1AA] mb-1"
                    >
                      Assentos
                    </label>
                    <input
                      id="sim-seats"
                      type="number"
                      min="1"
                      value={simSeats}
                      onChange={(e) => setSimSeats(e.target.value)}
                      className="h-8 w-full rounded-md border border-[#27272A] bg-[#09090B] px-2.5 font-mono text-xs tabular-nums text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="sim-focus"
                      className="block text-[11px] text-[#A1A1AA] mb-1"
                    >
                      Foco
                    </label>
                    <input
                      id="sim-focus"
                      type="text"
                      value={simFocus}
                      onChange={(e) => setSimFocus(e.target.value)}
                      className="h-8 w-full rounded-md border border-[#27272A] bg-[#09090B] px-2.5 font-mono text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSimulateAgentCall}
                  disabled={simLoading}
                  className="w-full inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#06B6D4]/40 bg-[#06B6D4]/10 px-3 text-xs font-medium text-[#22D3EE] hover:bg-[#06B6D4]/20 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {simLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Executando MCP real...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" strokeWidth={1.75} />
                      <span>Executar Chamada Real (WebMCP)</span>
                    </>
                  )}
                </button>
              </div>

              {simError && (
                <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                  <AlertCircle className="h-3.5 w-3.5 text-red-400 shrink-0" />
                  <span>{simError}</span>
                </div>
              )}

              {simResponse ? (
                <div className="border-t border-[#27272A] pt-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#10B981]">{simResponse.status}</span>
                    <span className="text-[#71717A] tabular-nums">
                      {simResponse.latencyMs}ms
                    </span>
                  </div>
                  <p className="text-[11px] text-[#E4E4E7]">
                    {simResponse.planSummary}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#27272A]/70">
                    <span className="font-mono text-[11px] text-[#10B981]">
                      Cupom: {simResponse.coupon}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          "sim_agent_coupon",
                          simResponse.coupon,
                          `Cupom ${simResponse.coupon} copiado`
                        )
                      }
                      className="text-[11px] font-medium text-[#10B981] hover:underline cursor-pointer"
                    >
                      {copiedKey === "sim_agent_coupon" ? "Copiado" : "Copiar"}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-[#A1A1AA] truncate">
                      {simResponse.trackingRedirectUrl || simResponse.utmUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          "sim_agent_utm",
                          simResponse.trackingRedirectUrl || simResponse.utmUrl,
                          "Link rastreado da chamada WebMCP copiado"
                        )
                      }
                      className="text-[11px] font-medium text-[#06B6D4] hover:underline shrink-0 cursor-pointer"
                    >
                      {copiedKey === "sim_agent_utm" ? "Copiado" : "Copiar URL"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border-t border-[#27272A] pt-3 text-[11px] text-[#71717A]">
                  Dispare uma chamada real para <span className="font-mono text-[#D4D4D8]">POST /api/mcp/{workspace.id}</span> e inspecione o payload retornado ao agente.
                </div>
              )}
            </div>
          </section>

          {/* Terminais Embutidos (llms.txt, <head> WebMCP e /.well-known/webmcp.json) */}
          <section
            className={`grid grid-cols-1 gap-6 ${
              activeTab === "all" ? "xl:grid-cols-2" : ""
            }`}
          >
            {(activeTab === "all" || activeTab === "llms") && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                    <FileCode2
                      className="h-4 w-4 text-[#06B6D4]"
                      strokeWidth={1.5}
                    />
                    <span>Arquivo llms.txt para Crawlers de IA</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#71717A]">
                    /{cleanDomain}/llms.txt
                  </span>
                </div>
                <CodeTerminal
                  filename="llms.txt"
                  languageLabel="Markdown · GEO Index"
                  code={currentResult.llmsTxt}
                  mimeType="text/plain;charset=utf-8"
                  onCopy={onNotifyAction}
                  onDownload={onNotifyAction}
                />
              </div>
            )}

            {(activeTab === "all" || activeTab === "webmcp") && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                    <Code2
                      className="h-4 w-4 text-[#6366F1]"
                      strokeWidth={1.5}
                    />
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
                  mimeType="text/html;charset=utf-8"
                  onCopy={onNotifyAction}
                  onDownload={onNotifyAction}
                />
              </div>
            )}

            {(activeTab === "all" || activeTab === "manifest") && (
              <div
                className={`space-y-2.5 ${
                  activeTab === "all" ? "xl:col-span-2" : ""
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                    <FileJson
                      className="h-4 w-4 text-[#10B981]"
                      strokeWidth={1.5}
                    />
                    <span>Manifesto /.well-known/webmcp.json</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#71717A]">
                    https://{cleanDomain}/.well-known/webmcp.json
                  </span>
                </div>
                <CodeTerminal
                  filename="webmcp.json"
                  languageLabel="JSON · /.well-known/webmcp.json"
                  code={manifestContent}
                  mimeType="application/json;charset=utf-8"
                  maxHeightClass="max-h-[340px]"
                  onCopy={onNotifyAction}
                  onDownload={onNotifyAction}
                />
              </div>
            )}
          </section>

          {/* Verificação HTTPS Real do Domínio */}
          <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 text-[#10B981]"
                    strokeWidth={1.5}
                  />
                  <h3 className="text-sm font-semibold text-[#FAFAFA]">
                    Verificação Pública no Domínio (HTTPS)
                  </h3>
                </div>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Valide ao vivo se <span className="font-mono text-[#E4E4E7]">https://{cleanDomain || "seudominio.com.br"}/llms.txt</span> e{" "}
                  <span className="font-mono text-[#E4E4E7]">/.well-known/webmcp.json</span> já estão respondendo para crawlers e agentes.
                </p>
              </div>
              <button
                type="button"
                onClick={handleVerifyDomain}
                disabled={verifyLoading || !cleanDomain}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-4 text-xs font-semibold text-[#10B981] hover:bg-[#10B981]/20 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {verifyLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Verificando HTTPS...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Verificar Domínio via HTTPS</span>
                  </>
                )}
              </button>
            </div>

            {verifyError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                <span>{verifyError}</span>
              </div>
            )}

            {verifyResult ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#27272A]">
                <div className="pb-3 md:pb-0 md:pr-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#FAFAFA]">
                      /llms.txt
                    </span>
                    {verifyResult.llmsTxt.ok ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-[#10B981]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>HTTP {verifyResult.llmsTxt.status} · Publicado</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-amber-400">
                        <XCircle className="h-3.5 w-3.5" />
                        <span>
                          {verifyResult.llmsTxt.status
                            ? `HTTP ${verifyResult.llmsTxt.status}`
                            : "Inacessível"}
                        </span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#A1A1AA] font-mono break-all">
                    {verifyResult.llmsTxt.ok && verifyResult.llmsTxt.preview
                      ? verifyResult.llmsTxt.preview
                      : verifyResult.llmsTxt.error ||
                        "Arquivo ainda não publicado na raiz do domínio."}
                  </p>
                </div>

                <div className="pt-3 md:pt-0 md:pl-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#FAFAFA]">
                      /.well-known/webmcp.json
                    </span>
                    {verifyResult.webMcpManifest.ok &&
                    verifyResult.webMcpManifest.validJson ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-[#10B981]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          HTTP {verifyResult.webMcpManifest.status} ·{" "}
                          {verifyResult.webMcpManifest.toolsCount} tools
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-amber-400">
                        <XCircle className="h-3.5 w-3.5" />
                        <span>
                          {verifyResult.webMcpManifest.status
                            ? `HTTP ${verifyResult.webMcpManifest.status}`
                            : "Não publicado"}
                        </span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#A1A1AA]">
                    {verifyResult.webMcpManifest.ok &&
                    verifyResult.webMcpManifest.validJson
                      ? `Manifesto JSON válido encontrado em https://${verifyResult.domain}/.well-known/webmcp.json.`
                      : verifyResult.webMcpManifest.error ||
                        "Publique o JSON acima no diretório /.well-known/ do servidor web."}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#71717A]">
                Clique em <strong className="text-[#D4D4D8]">Verificar Domínio via HTTPS</strong> após publicar os arquivos no servidor para confirmar que crawlers externos já conseguem lê-los.
              </div>
            )}
          </section>

          {/* Publicação Rápida na Borda (Edge Deploy sem mexer no servidor legado) */}
          <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] pb-4">
              <div>
                <h3 className="text-sm font-semibold text-[#FAFAFA]">
                  Publicação em 1 Minuto no Domínio do Cliente (Edge Deploy)
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Sirva <span className="font-mono text-[#06B6D4]">/llms.txt</span> e{" "}
                  <span className="font-mono text-[#10B981]">/.well-known/webmcp.json</span> em{" "}
                  <span className="font-mono text-[#E4E4E7]">{cleanDomain || "seudominio.com.br"}</span>{" "}
                  sem precisar alterar pastas internas do site principal.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-[#27272A] bg-[#09090B] p-0.5 w-fit shrink-0">
                {(
                  [
                    { id: "cloudflare", label: "Cloudflare Worker" },
                    { id: "vercel", label: "Vercel" },
                    { id: "nginx", label: "Nginx" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEdgeTarget(opt.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      edgeTarget === opt.id
                        ? "bg-[#18181B] text-[#FAFAFA]"
                        : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <CodeTerminal
              filename={edgeCodeMap.filename}
              languageLabel={edgeCodeMap.lang}
              code={edgeCodeMap.code}
              mimeType={edgeCodeMap.mime}
              maxHeightClass="max-h-[300px]"
              onCopy={onNotifyAction}
              onDownload={onNotifyAction}
            />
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
        </>
      )}
    </div>
  );
}
