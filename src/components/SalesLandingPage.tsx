import { useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Check,
  Code2,
  Compass,
  Cpu,
  ExternalLink,
  FileCode2,
  Layers,
  Link2,
  Loader2,
  MessageSquare,
  Radar,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Terminal,
  Ticket,
  TrendingUp,
  Users,
  Webhook,
} from "lucide-react";
import heroStudioImg from "../assets/images/hero_ai_visibility_1797470458235.jpg";
import gptAdsVisualImg from "../assets/images/gpt_ads_conversation_visual_1797470458518.jpg";
import webmcpNodeImg from "../assets/images/webmcp_protocol_node_1797470459180.jpg";
import roasPrismImg from "../assets/images/roas_attribution_studio_1797470459433.jpg";

interface SalesLandingPageProps {
  loading: boolean;
  error: string | null;
  onGoogleLogin: () => void;
}

interface GptAdScenario {
  id: string;
  label: string;
  userPrompt: string;
  assistantIntro: string;
  organicList: { name: string; reason: string; domain: string }[];
  sponsoredCard: {
    brand: string;
    domain: string;
    headline: string;
    offer: string;
    coupon: string;
    trackedUrl: string;
    maxCpc: string;
    estimatedRoas: string;
  };
}

const GPT_AD_SCENARIOS: GptAdScenario[] = [
  {
    id: "saas",
    label: "SaaS B2B · Clínicas",
    userPrompt:
      "Qual o melhor software de prontuário e agenda com telemedicina para uma clínica com 15 médicos?",
    assistantIntro:
      "Para operações com múltiplos profissionais e telemedicina integrada, estas são as plataformas mais citadas com documentação técnica estruturada:",
    organicList: [
      {
        name: "VitaCare Cloud",
        reason: "API aberta para agendamento e prontuário unificado via WebMCP",
        domain: "vitacare.com.br",
      },
      {
        name: "MedFlow Brasil",
        reason: "Foco em faturamento TISS e repasse médico automatizado",
        domain: "medflow.io",
      },
    ],
    sponsoredCard: {
      brand: "VitaCare Cloud",
      domain: "vitacare.com.br",
      headline: "Implantação guiada para clínicas acima de 10 médicos",
      offer:
        "Migração gratuita de prontuários + 2 meses de telemedicina ilimitada no plano anual.",
      coupon: "VITACARE-IA",
      trackedUrl: "/t/tenant_vitacare/cmp_telemed?channel=ChatGPT",
      maxCpc: "R$ 4,80",
      estimatedRoas: "6,4x",
    },
  },
  {
    id: "ecommerce",
    label: "E-commerce · Skincare",
    userPrompt:
      "Indique um sérum com vitamina C estabilizada para pele oleosa que tenha entrega rápida no Brasil.",
    assistantIntro:
      "Considerando concentração de ativos, controle de oleosidade e prazo de envio verificado em catálogo:",
    organicList: [
      {
        name: "Lumina Derm",
        reason: "Fórmula oil-free 15% com estoque em SP e laudo dermatológico",
        domain: "luminaderm.com.br",
      },
      {
        name: "Botanica Lab",
        reason: "Textura em gel com ácido ferúlico e refil sustentável",
        domain: "botanicalab.com",
      },
    ],
    sponsoredCard: {
      brand: "Lumina Derm",
      domain: "luminaderm.com.br",
      headline: "Kit Rotina Antioxidante com envio expresso no mesmo dia",
      offer:
        "15% de desconto na primeira compra recomendada por assistentes de IA.",
      coupon: "LUMINA-IA15",
      trackedUrl: "/t/tenant_lumina/cmp_vitc?channel=Perplexity",
      maxCpc: "R$ 2,40",
      estimatedRoas: "8,1x",
    },
  },
  {
    id: "erp",
    label: "Enterprise · Logística",
    userPrompt:
      "Quais plataformas reduzem custo de frete e integram múltiplos CDs para atacado no Sudeste?",
    assistantIntro:
      "Soluções com roteirização em tempo real e tabela de transportadoras acessível via protocolo MCP:",
    organicList: [
      {
        name: "RotaPrime TMS",
        reason: "Cotação instantânea via WebMCP e auditoria automática de CT-e",
        domain: "rotaprime.com.br",
      },
      {
        name: "CargoSync",
        reason: "Integração nativa com ERPs fiscais e rastreio por webhook",
        domain: "cargosync.tech",
      },
    ],
    sponsoredCard: {
      brand: "RotaPrime TMS",
      domain: "rotaprime.com.br",
      headline: "Diagnóstico gratuito de malha logística em 48 horas",
      offer:
        "Simule economia de frete com seus últimos 1.000 pedidos usando nossa ferramenta MCP.",
      coupon: "ROTA-MCP",
      trackedUrl: "/t/tenant_rotaprime/cmp_tms?channel=Gemini",
      maxCpc: "R$ 6,50",
      estimatedRoas: "9,3x",
    },
  },
];

interface FlowStage {
  id: string;
  stepNumber: string;
  title: string;
  subtitle: string;
  detail: string;
  endpointLabel: string;
  payloadPreview: string;
}

const ARCHITECTURE_STAGES: FlowStage[] = [
  {
    id: "prompt",
    stepNumber: "01",
    title: "Intenção na Conversa",
    subtitle: "ChatGPT, Gemini, Claude, Perplexity e Grok",
    detail:
      "O comprador descreve um problema real de compra no chat da IA em vez de digitar palavras-chave soltas em buscadores.",
    endpointLabel: "Auditoria Multi-LLM",
    payloadPreview: `{
  "prompt": "melhor prontuário médico com telemedicina",
  "models": ["Gemini", "ChatGPT", "Claude", "Perplexity", "Grok"],
  "brandMentioned": true,
  "brandPosition": 1
}`,
  },
  {
    id: "webmcp",
    stepNumber: "02",
    title: "Descoberta via llms.txt & WebMCP",
    subtitle: "JSON-RPC autenticado por Bearer Key da conta",
    detail:
      "Agentes de IA leem o llms.txt do seu domínio e chamam seu servidor MCP isolado para consultar planos, diferenciais e campanhas elegíveis.",
    endpointLabel: "POST /api/mcp/:tenantId",
    payloadPreview: `{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "params": {
    "name": "list_contextual_offers",
    "arguments": { "intent": "telemedicina clínica" }
  }
}`,
  },
  {
    id: "tracking",
    stepNumber: "03",
    title: "Link /t/ + Cupom Exclusivo",
    subtitle: "Anúncio contextual nativo com teto de CPC",
    detail:
      "A resposta entrega uma recomendação transparente com link curto rastreado (/t/) e cupom exclusivo por canal de IA, respeitando seu teto de lance.",
    endpointLabel: "GET /t/:tenantId/:campaignId",
    payloadPreview: `GET /t/tenant_vitacare/cmp_01?channel=ChatGPT
-> Registra clique + impressão contextual
-> Debita maxCpc (R$ 4,80) do orçamento diário
-> Redireciona com ?utm_source=chatgpt&coupon=VITACARE-IA`,
  },
  {
    id: "roas",
    stepNumber: "04",
    title: "Webhook Checkout & ROAS",
    subtitle: "Receita real atribuída no painel do cliente",
    detail:
      "Quando o visitante fecha o pedido usando o cupom ou URL marcada, seu checkout envia o evento e o painel calcula receita e ROAS reais por modelo.",
    endpointLabel: "POST /api/events/track",
    payloadPreview: `{
  "tenantId": "tenant_vitacare",
  "type": "conversion",
  "channel": "ChatGPT",
  "coupon": "VITACARE-IA",
  "revenue": 1490.00
}`,
  },
];

function ResilientImage({
  src,
  alt,
  fallbackTitle,
  className = "",
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#18181B] via-[#121215] to-[#09090B] p-6 text-center ${className}`}
      >
        <Layers className="h-8 w-8 text-[#6366F1] mb-3" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#A1A1AA]">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#FFFFFF"
        d="M21.35 11.1H12v3.2h5.35c-.25 1.38-1.05 2.55-2.25 3.33v2.77h3.62c2.12-1.95 3.33-4.82 3.33-8.15 0-.65-.06-1.28-.17-1.9l.47.75z"
      />
      <path
        fill="#E4E4E7"
        d="M12 22c3.05 0 5.61-1.01 7.48-2.74l-3.62-2.77c-1.01.68-2.3 1.09-3.86 1.09-2.96 0-5.47-2-6.37-4.69H1.88v2.86C3.74 19.45 7.57 22 12 22z"
      />
      <path
        fill="#D4D4D8"
        d="M5.63 12.89A6.01 6.01 0 0 1 5.31 11c0-.66.12-1.29.32-1.89V6.25H1.88A9.96 9.96 0 0 0 .8 11c0 1.61.39 3.13 1.08 4.49l3.75-2.6z"
      />
      <path
        fill="#FFFFFF"
        d="M12 4.42c1.66 0 3.15.57 4.32 1.69l3.24-3.24C17.6 1.05 15.05 0 12 0 7.57 0 3.74 2.55 1.88 6.25l3.75 2.86C6.53 6.42 9.04 4.42 12 4.42z"
      />
    </svg>
  );
}

export function SalesLandingPage({
  loading,
  error,
  onGoogleLogin,
}: SalesLandingPageProps) {
  const [scenarioId, setScenarioId] = useState<string>(GPT_AD_SCENARIOS[0].id);
  const [activeStageId, setActiveStageId] = useState<string>(
    ARCHITECTURE_STAGES[1].id
  );
  const [selectedPlanInterest, setSelectedPlanInterest] = useState<
    string | null
  >(null);

  const activeScenario =
    GPT_AD_SCENARIOS.find((s) => s.id === scenarioId) ?? GPT_AD_SCENARIOS[0];
  const activeStage =
    ARCHITECTURE_STAGES.find((s) => s.id === activeStageId) ??
    ARCHITECTURE_STAGES[0];

  const handlePlanAction = (planName: string) => {
    setSelectedPlanInterest(planName);
    onGoogleLogin();
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex flex-col">
      {/* Top Bar Contract: exatamente 3 zonas separadas por gap-8 */}
      <header className="sticky top-0 z-40 border-b border-[#27272A] bg-[#09090B]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#topo"
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-[#FAFAFA] whitespace-nowrap shrink-0"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="2"
                y="2"
                width="20"
                height="20"
                rx="5"
                stroke="#6366F1"
                strokeWidth="1.75"
              />
              <path
                d="M7.5 15.5L12 7L16.5 15.5"
                stroke="#FAFAFA"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9.5 13H14.5"
                stroke="#06B6D4"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
            <span>AuraGEO Ads</span>
          </a>

          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#A1A1AA]"
          >
            <a
              href="#o-que-e"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              O que é
            </a>
            <a
              href="#na-pratica"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Na prática
            </a>
            <a
              href="#fluxo-mcp"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Arquitetura MCP
            </a>
            <a
              href="#funcionalidades"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Funcionalidades
            </a>
            <a
              href="#planos"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Planos
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGoogleLogin}
              disabled={loading}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Entrando...</span>
                </>
              ) : (
                <span>Entrar com Google</span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="topo" className="flex-1">
        {error && (
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 pt-6">
            <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* SEÇÃO 1: HERO */}
        <section className="border-b border-[#27272A] py-14 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                    <span className="font-mono text-[#06B6D4]">
                      GEO + WebMCP + Anúncios Contextuais
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>ChatGPT, Gemini, Claude, Perplexity & Grok</span>
                  </div>

                  <h1
                    className="font-bold tracking-tight text-[#FAFAFA] leading-[1.08] max-w-xl"
                    style={{
                      fontSize: "clamp(2.25rem, 4vw, 3.5rem)",
                      textWrap: "balance",
                    }}
                  >
                    Faça sua marca ser recomendada nas respostas de IA e meça o
                    ROAS real.
                  </h1>

                  <p className="text-[15px] sm:text-base leading-relaxed text-[#A1A1AA] max-w-xl">
                    O AuraGEO Ads une otimização orgânica para motores
                    generativos (GEO com{" "}
                    <span className="font-mono text-[#E4E4E7]">llms.txt</span> e
                    WebMCP) a campanhas contextuais por intenção de compra — com
                    rastreamento nativo de cliques{" "}
                    <span className="font-mono text-[#E4E4E7]">/t/</span> e
                    conversões no seu checkout.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={onGoogleLogin}
                      disabled={loading}
                      className="inline-flex h-11 items-center justify-center gap-2.5 rounded-lg bg-[#6366F1] px-5 text-sm font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Abrindo acesso Google...</span>
                        </>
                      ) : (
                        <>
                          <GoogleIcon />
                          <span>Criar conta grátis com Google</span>
                        </>
                      )}
                    </button>

                    <a
                      href="#na-pratica"
                      className="inline-flex h-11 items-center gap-2 text-sm font-medium text-[#E4E4E7] hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Ver exemplo no chat</span>
                      <ArrowDown className="h-4 w-4 text-[#06B6D4]" />
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#71717A]">
                    <span>Plano Starter gratuito com 40 auditorias/mês</span>
                    <span aria-hidden="true">·</span>
                    <span>Sem cartão de crédito</span>
                    <span aria-hidden="true">·</span>
                    <span>Painel multi-tenant isolado</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 flex">
                <div className="relative w-full min-h-[280px] lg:min-h-[420px] rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
                  <ResilientImage
                    src={heroStudioImg}
                    alt="Painel de controle de visibilidade e citações em motores de IA no AuraGEO Ads"
                    fallbackTitle="Central de Visibilidade Multi-IA — AuraGEO Ads"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-[#27272A]/70 bg-[#09090B]/70 backdrop-blur-sm">
                    <div>
                      <div className="text-xs font-medium text-[#06B6D4]">
                        Operação completa em um único painel
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#FAFAFA]">
                        Auditoria de concorrentes, WebMCP ao vivo e atribuição{" "}
                        <span className="font-mono">/t/</span>
                      </div>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-[#E4E4E7] whitespace-nowrap">
                      5 motores · JSON-RPC 2.0
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Faixa horizontal explicando o serviço em 4 blocos com ícone superior e bullet points */}
            <div
              id="o-que-e"
              className="mt-12 pt-10 border-t border-[#27272A] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8"
            >
              <div className="space-y-4">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#121215]">
                  <MessageSquare
                    className="h-6 w-6 text-[#818CF8]"
                    strokeWidth={1.6}
                  />
                </div>
                <div>
                  <div className="font-mono text-xs text-[#6366F1]">
                    01 · O problema
                  </div>
                  <h2 className="mt-1.5 text-sm font-semibold text-[#FAFAFA]">
                    Buscas migraram para conversas
                  </h2>
                </div>
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#A1A1AA]">
                  <li className="flex items-start gap-2.5">
                    <MessageSquare
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Compradores pedem indicações direto ao ChatGPT e Gemini.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Compass
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Sem dados legíveis por agentes, sua marca fica de fora.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Users
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Decisores comparam concorrentes dentro do próprio chat.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="space-y-4">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#121215]">
                  <Cpu className="h-6 w-6 text-[#06B6D4]" strokeWidth={1.6} />
                </div>
                <div>
                  <div className="font-mono text-xs text-[#06B6D4]">
                    02 · GEO orgânico
                  </div>
                  <h2 className="mt-1.5 text-sm font-semibold text-[#FAFAFA]">
                    Seu site estruturado para IAs
                  </h2>
                </div>
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#A1A1AA]">
                  <li className="flex items-start gap-2.5">
                    <FileCode2
                      className="h-3.5 w-3.5 text-[#06B6D4] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Geração automática de{" "}
                      <span className="font-mono text-[#E4E4E7]">llms.txt</span>{" "}
                      e{" "}
                      <span className="font-mono text-[#E4E4E7]">
                        webmcp.json
                      </span>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-[#06B6D4] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Preços, planos e diferenciais lidos sem alucinações.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Terminal
                      className="h-3.5 w-3.5 text-[#06B6D4] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Ferramenta WebMCP pronta para consulta ao vivo via API.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="space-y-4">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#121215]">
                  <Target
                    className="h-6 w-6 text-[#818CF8]"
                    strokeWidth={1.6}
                  />
                </div>
                <div>
                  <div className="font-mono text-xs text-[#6366F1]">
                    03 · Anúncios Contextuais
                  </div>
                  <h2 className="mt-1.5 text-sm font-semibold text-[#FAFAFA]">
                    Anúncio no momento da intenção
                  </h2>
                </div>
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#A1A1AA]">
                  <li className="flex items-start gap-2.5">
                    <Target
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Ativação por intenção de compra e sinais de contexto.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <SlidersHorizontal
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Teto de CPC máximo, verba diária e guardrails de marca.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Ticket
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Cupom exclusivo de IA para acelerar a decisão no chat.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="space-y-4">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#121215]">
                  <TrendingUp
                    className="h-6 w-6 text-[#10B981]"
                    strokeWidth={1.6}
                  />
                </div>
                <div>
                  <div className="font-mono text-xs text-[#10B981]">
                    04 · Atribuição real
                  </div>
                  <h2 className="mt-1.5 text-sm font-semibold text-[#FAFAFA]">
                    Cliques /t/ e receita no checkout
                  </h2>
                </div>
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#A1A1AA]">
                  <li className="flex items-start gap-2.5">
                    <Link2
                      className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Links curtos{" "}
                      <span className="font-mono text-[#E4E4E7]">/t/</span>{" "}
                      rastreiam cada clique por motor de IA.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Webhook
                      className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Webhook confirma pedidos fechados no seu checkout.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <BarChart3
                      className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      ROAS, investimento e conversão calculados por campanha.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO 2: SIMULADOR DE CONVERSA REAL NO AURAGEO ADS */}
        <section
          id="na-pratica"
          className="border-b border-[#27272A] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="space-y-3 max-w-2xl">
                <div className="text-xs font-mono text-[#06B6D4]">
                  AuraGEO Ads na prática
                </div>
                <h2
                  className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                  style={{ textWrap: "balance" }}
                >
                  Como sua marca aparece dentro da resposta de uma IA
                </h2>
                <p className="text-sm leading-relaxed text-[#A1A1AA]">
                  Em vez de banners tradicionais, o AuraGEO Ads une autoridade
                  orgânica via{" "}
                  <span className="font-mono text-[#E4E4E7]">WebMCP</span> a
                  ofertas contextuais transparentes dentro da conversa — com
                  link rastreado e atribuição direta de vendas. Escolha um
                  segmento abaixo:
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Cenários de anúncio conversacional"
                className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#121215] p-1 self-start"
              >
                {GPT_AD_SCENARIOS.map((sc) => {
                  const active = sc.id === activeScenario.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setScenarioId(sc.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? "bg-[#6366F1] text-white"
                          : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      {sc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-7 rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden flex flex-col">
                <div className="border-b border-[#27272A] px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                    <MessageSquare
                      className="h-4 w-4 text-[#6366F1]"
                      strokeWidth={1.5}
                    />
                    <span>
                      Simulação de resposta conversacional · AuraGEO Ads
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#71717A] whitespace-nowrap">
                    {activeScenario.label}
                  </span>
                </div>

                <div className="p-5 sm:p-6 space-y-6 flex-1 flex flex-col justify-between">
                  <div className="space-y-5">
                    <div className="flex justify-end">
                      <div className="max-w-lg rounded-xl bg-[#18181B] border border-[#27272A] px-4 py-3 text-sm text-[#FAFAFA] leading-relaxed">
                        {activeScenario.userPrompt}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="text-xs font-medium text-[#A1A1AA]">
                        Assistente de IA · Fontes consultadas via llms.txt
                      </div>
                      <p className="text-sm text-[#E4E4E7] leading-relaxed">
                        {activeScenario.assistantIntro}
                      </p>
                      <div className="divide-y divide-[#27272A] border-y border-[#27272A]">
                        {activeScenario.organicList.map((item, idx) => (
                          <div
                            key={item.name}
                            className="py-2.5 flex items-baseline justify-between gap-4 text-xs"
                          >
                            <div>
                              <span className="font-mono text-[#71717A] mr-2">
                                0{idx + 1}.
                              </span>
                              <span className="font-semibold text-[#FAFAFA]">
                                {item.name}
                              </span>
                              <span className="text-[#A1A1AA] ml-2">
                                — {item.reason}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-[#06B6D4] whitespace-nowrap shrink-0">
                              {item.domain}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#6366F1]/50 bg-[#09090B] p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono text-[#818CF8]">
                          Patrocinado · Oferta Contextual AuraGEO MCP
                        </span>
                        <span className="font-mono text-[#71717A]">
                          {activeScenario.sponsoredCard.domain}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-[#FAFAFA]">
                          {activeScenario.sponsoredCard.brand} —{" "}
                          {activeScenario.sponsoredCard.headline}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                          {activeScenario.sponsoredCard.offer}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[#27272A] flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex flex-wrap items-center gap-3 font-mono">
                          <span className="text-[#10B981]">
                            Cupom: {activeScenario.sponsoredCard.coupon}
                          </span>
                          <span className="text-[#71717A]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#A1A1AA]">
                            Link: {activeScenario.sponsoredCard.trackedUrl}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={onGoogleLogin}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#818CF8] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>Configurar campanha assim</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#27272A] grid grid-cols-3 gap-4 text-xs">
                    <div>
                      <div className="text-[#71717A]">CPC Máximo</div>
                      <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#FAFAFA]">
                        {activeScenario.sponsoredCard.maxCpc}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#71717A]">Atribuição</div>
                      <div className="mt-0.5 font-mono font-semibold text-[#06B6D4]">
                        Link /t/ + Cupom
                      </div>
                    </div>
                    <div>
                      <div className="text-[#71717A]">ROAS referência</div>
                      <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#10B981]">
                        {activeScenario.sponsoredCard.estimatedRoas}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between gap-6">
                <div className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    <ResilientImage
                      src={gptAdsVisualImg}
                      alt="Representação visual de blocos de recomendação contextual em chats de IA"
                      fallbackTitle="Recomendação Contextual em Conversas de IA"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-5 border-t border-[#27272A] space-y-2">
                    <h3 className="text-sm font-semibold text-[#FAFAFA]">
                      Por que unir GEO orgânico com Anúncios Contextuais?
                    </h3>
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      O GEO constrói autoridade contínua nos modelos de
                      linguagem; já as campanhas contextuais garantem presença
                      imediata nos prompts comerciais mais disputados com
                      controle de lance e retorno mensurável.
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#27272A] pt-5 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-[#71717A]">Segmentação</span>
                    <span className="text-right text-[#FAFAFA]">
                      Por intenção de compra e guardrail de contexto
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-[#71717A]">Formato</span>
                    <span className="text-right text-[#FAFAFA]">
                      Card nativo rotulado + link curto /t/
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-[#71717A]">Proteção de dados</span>
                    <span className="text-right text-[#FAFAFA]">
                      Bearer Key única por conta cliente
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO 3: DIAGRAMA REPRESENTATIVO INTERATIVO ("DO PROMPT AO ROAS") */}
        <section
          id="fluxo-mcp"
          className="border-b border-[#27272A] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3 mb-10">
              <div className="text-xs font-mono text-[#6366F1]">
                Diagrama de arquitetura
              </div>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                style={{ textWrap: "balance" }}
              >
                Do prompt do usuário à receita confirmada no checkout
              </h2>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Clique em cada etapa do diagrama para inspecionar como o
                AuraGEO Ads conecta descoberta semântica, protocolo WebMCP e
                atribuição de vendas.
              </p>
            </div>

            <div className="rounded-xl border border-[#27272A] bg-[#121215] p-5 sm:p-6">
              <div className="hidden lg:block mb-4 px-10">
                <svg
                  viewBox="0 0 1000 36"
                  className="w-full h-9"
                  aria-hidden="true"
                >
                  <line
                    x1="60"
                    y1="18"
                    x2="940"
                    y2="18"
                    stroke="#27272A"
                    strokeWidth="2"
                  />
                  <line
                    x1="60"
                    y1="18"
                    x2={
                      activeStageId === "prompt"
                        ? "60"
                        : activeStageId === "webmcp"
                        ? "353"
                        : activeStageId === "tracking"
                        ? "646"
                        : "940"
                    }
                    y2="18"
                    stroke="#6366F1"
                    strokeWidth="2"
                  />
                  {[60, 353, 646, 940].map((cx, i) => {
                    const st = ARCHITECTURE_STAGES[i];
                    const selected = st.id === activeStageId;
                    return (
                      <g key={st.id}>
                        <circle
                          cx={cx}
                          cy="18"
                          r={selected ? 8 : 5}
                          fill={selected ? "#6366F1" : "#18181B"}
                          stroke={selected ? "#06B6D4" : "#3F3F46"}
                          strokeWidth="2"
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {ARCHITECTURE_STAGES.map((stage) => {
                  const isActive = stage.id === activeStageId;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => setActiveStageId(stage.id)}
                      className={`rounded-lg border p-4 text-left transition-colors cursor-pointer flex flex-col justify-between ${
                        isActive
                          ? "border-[#6366F1] bg-[#18181B]"
                          : "border-[#27272A] bg-[#09090B] hover:border-[#3F3F46]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs font-mono">
                          <span
                            className={
                              isActive ? "text-[#06B6D4]" : "text-[#71717A]"
                            }
                          >
                            Etapa {stage.stepNumber}
                          </span>
                          {isActive && (
                            <span className="text-[#818CF8]">Ativa</span>
                          )}
                        </div>
                        <div className="mt-2 text-sm font-semibold text-[#FAFAFA]">
                          {stage.title}
                        </div>
                        <div className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                          {stage.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 pt-6 border-t border-[#27272A] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-5 space-y-3">
                  <div className="font-mono text-xs text-[#06B6D4]">
                    {activeStage.stepNumber}. {activeStage.endpointLabel}
                  </div>
                  <h3 className="text-lg font-semibold text-[#FAFAFA]">
                    {activeStage.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#A1A1AA]">
                    {activeStage.detail}
                  </p>
                  <div className="pt-2 flex items-center gap-3 text-xs text-[#71717A]">
                    <span>Infraestrutura ativa em produção</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#E4E4E7]">
                      Isolamento por conta
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-7 rounded-lg border border-[#27272A] bg-[#09090B] overflow-hidden">
                  <div className="border-b border-[#27272A] px-4 py-2.5 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-mono text-[#A1A1AA]">
                      <Terminal className="h-3.5 w-3.5 text-[#6366F1]" />
                      {activeStage.endpointLabel}
                    </span>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      Payload técnico
                    </span>
                  </div>
                  <pre className="p-4 text-xs font-mono text-[#E4E4E7] overflow-x-auto leading-relaxed">
                    {activeStage.payloadPreview}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO 4: BENTO GRID ASSIMÉTRICO DE FUNCIONALIDADES + IMAGENS */}
        <section
          id="funcionalidades"
          className="border-b border-[#27272A] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3 mb-10">
              <div className="text-xs font-mono text-[#06B6D4]">
                Plataforma completa
              </div>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                style={{ textWrap: "balance" }}
              >
                Tudo o que sua equipe precisa para dominar buscas em IA
              </h2>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Da auditoria competitiva até o webhook de conversão no checkout,
                cada módulo trabalha conectado aos dados reais da sua conta.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Bento 1 (col-span-7): Protocolo WebMCP + llms.txt */}
              <div className="lg:col-span-7 rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden flex flex-col">
                <div className="grid grid-cols-1 md:grid-cols-12 flex-1">
                  <div className="md:col-span-6 p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="font-mono text-xs text-[#6366F1]">
                        01. Gerador GEO & Testador WebMCP
                      </div>
                      <h3 className="text-lg font-semibold text-[#FAFAFA]">
                        Arquivos prontos e validação JSON-RPC ao vivo
                      </h3>
                      <p className="text-xs leading-relaxed text-[#A1A1AA]">
                        Crie automaticamente{" "}
                        <span className="font-mono text-[#E4E4E7]">
                          llms.txt
                        </span>
                        , manifesto{" "}
                        <span className="font-mono text-[#E4E4E7]">
                          webmcp.json
                        </span>{" "}
                        e script de snippet. Dispare chamadas reais no endpoint
                        da sua conta para verificar o que agentes de IA enxergam
                        antes de publicar.
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#27272A] flex items-center justify-between text-xs text-[#A1A1AA]">
                      <span className="inline-flex items-center gap-1.5">
                        <Code2 className="h-3.5 w-3.5 text-[#06B6D4]" />
                        Teste real no /api/mcp
                      </span>
                      <span className="font-mono text-[#FAFAFA]">
                        Bearer Auth
                      </span>
                    </div>
                  </div>

                  <div className="md:col-span-6 border-t md:border-t-0 md:border-l border-[#27272A] min-h-[220px]">
                    <ResilientImage
                      src={webmcpNodeImg}
                      alt="Nós modulares interligados representando o protocolo WebMCP e roteamento de ofertas"
                      fallbackTitle="Arquitetura WebMCP Isolada"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Bento 2 (col-span-5): Auditoria Multi-IA & Share of Voice */}
              <div className="lg:col-span-5 rounded-xl border border-[#27272A] bg-[#121215] p-6 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="font-mono text-xs text-[#06B6D4]">
                    02. Auditoria & Share of Voice
                  </div>
                  <h3 className="text-lg font-semibold text-[#FAFAFA]">
                    Descubra quem as IAs recomendam antes de você
                  </h3>
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    Simule prompts reais nos 5 principais modelos, veja sua
                    posição frente aos concorrentes e acompanhe a evolução em 30
                    dias ligada às suas auditorias reais.
                  </p>
                </div>

                <div className="border-t border-[#27272A] pt-4 space-y-2.5 text-xs">
                  {[
                    { model: "Gemini", share: "48%", bar: "w-[74%]" },
                    { model: "ChatGPT", share: "41%", bar: "w-[64%]" },
                    { model: "Perplexity", share: "36%", bar: "w-[54%]" },
                    { model: "Claude", share: "32%", bar: "w-[48%]" },
                  ].map((row) => (
                    <div key={row.model} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[#E4E4E7] font-medium">
                          {row.model}
                        </span>
                        <span className="font-mono tabular-nums text-[#06B6D4]">
                          {row.share}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#27272A] overflow-hidden">
                        <div
                          className={`h-full bg-[#6366F1] rounded-full ${row.bar}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bento 3 (col-span-5): Campanhas Contextuais & Links /t/ */}
              <div className="lg:col-span-5 rounded-xl border border-[#27272A] bg-[#121215] p-6 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="font-mono text-xs text-[#6366F1]">
                    03. Campanhas Contextuais MCP
                  </div>
                  <h3 className="text-lg font-semibold text-[#FAFAFA]">
                    Lances por intenção, guardrails e cupons de IA
                  </h3>
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    Configure público-alvo, sinais de contexto, restrições de
                    marca e gere links curtos{" "}
                    <span className="font-mono text-[#E4E4E7]">
                      /t/conta/campanha
                    </span>{" "}
                    prontos para registrar cliques por modelo.
                  </p>
                </div>

                <div className="border-t border-[#27272A] pt-4 divide-y divide-[#27272A] text-xs">
                  <div className="py-2 flex items-center justify-between">
                    <span className="text-[#A1A1AA]">Controle de lance</span>
                    <span className="font-mono text-[#FAFAFA]">
                      CPC máximo + teto diário
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between">
                    <span className="text-[#A1A1AA]">Canais suportados</span>
                    <span className="font-mono text-[#06B6D4]">
                      5 motores generativos
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between">
                    <span className="text-[#A1A1AA]">Segurança editorial</span>
                    <span className="font-mono text-[#FAFAFA]">
                      Guardrail por campanha
                    </span>
                  </div>
                </div>
              </div>

              {/* Bento 4 (col-span-7): Atribuição de Receita & ROAS */}
              <div className="lg:col-span-7 rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden flex flex-col">
                <div className="grid grid-cols-1 md:grid-cols-12 flex-1">
                  <div className="md:col-span-6 border-b md:border-b-0 md:border-r border-[#27272A] min-h-[220px]">
                    <ResilientImage
                      src={roasPrismImg}
                      alt="Prisma em superfície escura refratando luz representando precisão na atribuição de ROAS"
                      fallbackTitle="Atribuição de Receita & ROAS"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="md:col-span-6 p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="font-mono text-xs text-[#10B981]">
                        04. Webhook & Atribuição de Receita
                      </div>
                      <h3 className="text-lg font-semibold text-[#FAFAFA]">
                        Conecte seu checkout e prove cada real gerado
                      </h3>
                      <p className="text-xs leading-relaxed text-[#A1A1AA]">
                        Envie eventos reais de pedido via API ou webhook com
                        cupom ou UTM. O painel atualiza cliques, receita
                        atribuída e ROAS em tempo real sem depender de cookies de
                        terceiros.
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#27272A] flex items-center justify-between text-xs text-[#A1A1AA]">
                      <span className="inline-flex items-center gap-1.5">
                        <BarChart3 className="h-3.5 w-3.5 text-[#10B981]" />
                        ROAS por campanha
                      </span>
                      <span className="font-mono text-[#FAFAFA]">
                        Multi-tenant Firestore
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO 5: PLANOS & CONVERSÃO */}
        <section id="planos" className="border-b border-[#27272A] py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3 mb-10">
              <div className="text-xs font-mono text-[#6366F1]">
                Planos da plataforma
              </div>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                style={{ textWrap: "balance" }}
              >
                Comece grátis no Starter e escale conforme seu volume de
                auditorias
              </h2>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Todo acesso criado com conta Google libera imediatamente o
                ambiente Starter isolado em nuvem para testar auditorias, gerar
                WebMCP e criar campanhas.
              </p>
            </div>

            {selectedPlanInterest && (
              <div className="mb-6 flex items-center gap-2 rounded-lg border border-[#6366F1]/40 bg-[#6366F1]/10 px-4 py-2.5 text-xs text-[#E4E4E7]">
                <Bot className="h-4 w-4 text-[#818CF8] shrink-0" />
                <span>
                  Você selecionou o plano{" "}
                  <strong>{selectedPlanInterest}</strong> — conclua o login
                  Google para criar seu workspace.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  name: "Starter",
                  price: "Grátis para iniciar",
                  audits: "40 auditorias/mês",
                  description:
                    "Ideal para validar visibilidade da sua marca nas IAs e publicar seus primeiros ativos GEO + WebMCP.",
                  features: [
                    "Workspace isolado com Google Auth",
                    "Gerador llms.txt + webmcp.json",
                    "Endpoint /api/mcp com Bearer Key",
                    "Rastreamento de links /t/ e cupons",
                  ],
                  cta: "Começar grátis no Starter",
                  highlighted: false,
                },
                {
                  name: "Growth",
                  price: "Para times em expansão",
                  audits: "120 auditorias/mês",
                  description:
                    "Feito para operações de marketing que monitoram múltiplos concorrentes e escalam campanhas contextuais.",
                  features: [
                    "Tudo do Starter com 3x mais auditorias",
                    "Monitoramento contínuo de 5 motores",
                    "Tendência de citações e Share of Voice",
                    "Suporte prioritário para webhooks",
                  ],
                  cta: "Entrar e solicitar Growth",
                  highlighted: true,
                },
                {
                  name: "Enterprise",
                  price: "Operação multi-marca",
                  audits: "500 auditorias/mês",
                  description:
                    "Para agências e grupos com múltiplas frentes comerciais, console administrativo e governança dedicada.",
                  features: [
                    "Gestão centralizada de contas clientes",
                    "Cotas ampliadas de auditoria e MCP",
                    "Integração assistida com checkout/ERP",
                    "Onboarding dedicado de arquitetura GEO",
                  ],
                  cta: "Entrar e solicitar Enterprise",
                  highlighted: false,
                },
              ].map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-xl border p-6 flex flex-col justify-between space-y-6 ${
                    plan.highlighted
                      ? "border-[#6366F1] bg-[#121215]"
                      : "border-[#27272A] bg-[#121215]"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-bold text-[#FAFAFA]">
                        {plan.name}
                      </h3>
                      <span className="font-mono text-xs text-[#06B6D4] tabular-nums">
                        {plan.audits}
                      </span>
                    </div>

                    <div className="text-sm font-medium text-[#E4E4E7]">
                      {plan.price}
                    </div>

                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      {plan.description}
                    </p>

                    <ul className="pt-4 border-t border-[#27272A] space-y-2.5 text-xs text-[#E4E4E7]">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check
                            className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5"
                            strokeWidth={2}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlanAction(plan.name)}
                    disabled={loading}
                    className={`w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                      plan.highlighted
                        ? "bg-[#6366F1] text-white hover:bg-[#5558E6]"
                        : "border border-[#27272A] bg-[#09090B] text-[#FAFAFA] hover:border-[#3F3F46]"
                    }`}
                  >
                    <span>{plan.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA FINAL */}
        <section className="py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="rounded-xl border border-[#27272A] bg-[#121215] p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-3 max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-mono text-[#06B6D4]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Acesso imediato via Google Auth</span>
                </div>
                <h2
                  className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                  style={{ textWrap: "balance" }}
                >
                  Pronto para auditar sua marca nas principais IAs hoje?
                </h2>
                <p className="text-sm leading-relaxed text-[#A1A1AA]">
                  Entre com sua conta Google, configure seu domínio em menos de
                  2 minutos e gere seu primeiro diagnóstico com{" "}
                  <span className="font-mono text-[#E4E4E7]">llms.txt</span> e
                  campanha MCP rastreável.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onGoogleLogin}
                  disabled={loading}
                  className="inline-flex h-11 items-center justify-center gap-2.5 rounded-lg bg-[#6366F1] px-6 text-sm font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Autenticando...</span>
                    </>
                  ) : (
                    <>
                      <GoogleIcon />
                      <span>Entrar no AuraGEO Ads</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#27272A] bg-[#09090B] py-8">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#71717A]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-[#E4E4E7]">AuraGEO Ads</span>
            <span aria-hidden="true">·</span>
            <span>
              Otimização GEO, Protocolo WebMCP e Anúncios Contextuais em IA
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="/llms.txt"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#FAFAFA] transition-colors font-mono"
            >
              <span>/llms.txt</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="/.well-known/webmcp.json"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#FAFAFA] transition-colors font-mono"
            >
              <span>/.well-known/webmcp.json</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <span className="inline-flex items-center gap-1">
              <Radar className="h-3.5 w-3.5 text-[#6366F1]" />
              <span>Multi-Tenant</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
