import { FormEvent, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  Code2,
  Compass,
  Cpu,
  ExternalLink,
  FileCode2,
  Globe,
  Layers,
  Link2,
  Loader2,
  Menu,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Stethoscope,
  Target,
  Terminal,
  Ticket,
  TrendingUp,
  Users,
  Webhook,
  X,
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
    title: "Descoberta via llms.txt e WebMCP",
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
    title: "Webhook Checkout e ROAS",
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

const FAQ_ITEMS = [
  {
    question: "Preciso de programador para colocar o AuraGEO Ads no ar?",
    answer:
      "Para auditar seus concorrentes e criar campanhas com link rastreado /t/ e cupom exclusivo, você não precisa de nenhuma linha de código. Para otimização orgânica no site, nossa plataforma gera o arquivo llms.txt e o manifesto prontos para copiar e colar ou enviar em 1 minuto para quem cuida do domínio.",
  },
  {
    question: "Como tenho certeza de que a venda veio mesmo de uma IA?",
    answer:
      "Cada campanha gera um link curto /t/ com identificação de origem por modelo (ChatGPT, Gemini, Claude, Perplexity ou Grok) e um cupom próprio. Quando o pedido fecha no seu checkout com esse cupom ou parâmetro, o webhook registra a venda e calcula o ROAS real no painel.",
  },
  {
    question: "Funciona para loja virtual, software B2B, clínica ou serviço local?",
    answer:
      "Sim. Você informa seu segmento, público, concorrentes e diferenciais. O gerador estrutura seus produtos ou serviços para os assistentes de IA e adapta as auditorias e ofertas contextuais para o vocabulário do seu comprador.",
  },
  {
    question: "Posso limitar o orçamento e pausar campanhas quando quiser?",
    answer:
      "Sim. Em cada campanha você define o lance máximo por clique (CPC) e o teto de verba diária, além de regras do que pode ou não ser citado sobre a marca. Você pausa ou ajusta valores em um clique.",
  },
  {
    question: "Preciso cadastrar cartão de crédito para começar?",
    answer:
      "Não. Ao entrar com sua conta Google você libera na hora o plano Starter gratuito com 40 auditorias mensais, gerador de llms.txt, testador WebMCP e links rastreados para validar tudo na prática.",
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
  const [brandInput, setBrandInput] = useState("");
  const [scenarioId, setScenarioId] = useState<string>(GPT_AD_SCENARIOS[0].id);
  const [activeStageId, setActiveStageId] = useState<string>(
    ARCHITECTURE_STAGES[1].id
  );
  const [showTechInspector, setShowTechInspector] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);
  const [selectedPlanInterest, setSelectedPlanInterest] = useState<
    string | null
  >(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Commercial contact form state (Growth / Enterprise)
  const [showContactForm, setShowContactForm] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadPlan, setLeadPlan] = useState("Enterprise");
  const [leadNotes, setLeadNotes] = useState("");
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadSuccess, setLeadSuccess] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);

  const activeScenario =
    GPT_AD_SCENARIOS.find((s) => s.id === scenarioId) ?? GPT_AD_SCENARIOS[0];
  const activeStage =
    ARCHITECTURE_STAGES.find((s) => s.id === activeStageId) ??
    ARCHITECTURE_STAGES[0];

  const persistLeadDraftAndLogin = (planName?: string) => {
    try {
      const trimmed = brandInput.trim();
      if (trimmed || planName) {
        window.localStorage.setItem(
          "aurageo_lead_draft",
          JSON.stringify({
            brandInput: trimmed,
            selectedPlan: planName || "Starter",
          })
        );
      }
    } catch {
      // Ignore storage error
    }
    onGoogleLogin();
  };

  const handleHeroDiagnosticSubmit = (e: FormEvent) => {
    e.preventDefault();
    persistLeadDraftAndLogin("Starter");
  };

  const handlePlanAction = (planName: string) => {
    if (planName === "Enterprise") {
      setLeadPlan("Enterprise");
      setShowContactForm(true);
      setLeadSuccess(null);
      setLeadError(null);
      return;
    }
    setSelectedPlanInterest(planName);
    persistLeadDraftAndLogin(planName);
  };

  const handleLeadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (leadSubmitting) return;
    setLeadSubmitting(true);
    setLeadError(null);
    setLeadSuccess(null);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: leadName,
          email: leadEmail,
          companyOrDomain: leadCompany || brandInput,
          plan: leadPlan,
          notes: leadNotes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setLeadError(
          data.error || "Não foi possível enviar sua solicitação agora."
        );
      } else {
        setLeadSuccess(
          "Solicitação registrada! Nosso time comercial responderá no e-mail informado, ou se preferir você já pode testar o plano Starter grátis agora."
        );
        setLeadName("");
        setLeadEmail("");
        setLeadCompany("");
        setLeadNotes("");
      }
    } catch {
      setLeadError("Falha de conexão ao enviar contato.");
    } finally {
      setLeadSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#09090B] text-[#FAFAFA] flex flex-col">
      {/* Top Bar Contract: exatamente 3 zonas */}
      <header className="sticky top-0 z-40 border-b border-[#27272A] bg-[#09090B]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 lg:gap-8 px-4 sm:px-6 lg:px-8">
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
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#A1A1AA]"
          >
            <a
              href="#o-que-e"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              O que é
            </a>
            <a
              href="#antes-depois"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Antes e Depois
            </a>
            <a
              href="#para-quem"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Para quem é
            </a>
            <a
              href="#fluxo-mcp"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Como funciona
            </a>
            <a
              href="#planos"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Planos
            </a>
            <a
              href="#faq"
              className="hover:text-[#FAFAFA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Dúvidas
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => persistLeadDraftAndLogin("Starter")}
              disabled={loading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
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

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? "Fechar menu" : "Abrir menu"}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#27272A] bg-[#121215] text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors cursor-pointer"
            >
              {mobileNavOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <nav
            aria-label="Navegação mobile e tablet"
            className="lg:hidden border-t border-[#27272A] bg-[#09090B] px-4 sm:px-6 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-medium text-[#A1A1AA]"
          >
            {[
              { href: "#o-que-e", label: "O que é" },
              { href: "#antes-depois", label: "Antes e Depois" },
              { href: "#para-quem", label: "Para quem é" },
              { href: "#fluxo-mcp", label: "Como funciona" },
              { href: "#planos", label: "Planos" },
              { href: "#faq", label: "Dúvidas" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className="flex h-10 items-center rounded-lg px-3 hover:bg-[#121215] hover:text-[#FAFAFA] transition-colors whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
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

        {/* SEÇÃO 1: HERO COM MICRO-CONVERSÃO INTERATIVA */}
        <section className="border-b border-[#27272A] py-14 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-6 min-w-0 flex flex-col justify-between space-y-8">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                    <span className="font-medium text-[#E4E4E7]">
                      ChatGPT, Gemini, Claude, Perplexity e Grok
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Visibilidade orgânica + Anúncios Contextuais</span>
                  </div>

                  <h1
                    className="font-bold tracking-tight text-[#FAFAFA] leading-[1.08] max-w-xl"
                    style={{
                      fontSize: "clamp(2rem, 4vw, 3.2rem)",
                      textWrap: "balance",
                    }}
                  >
                    Seu próximo cliente já pergunta à IA antes de comprar. Sua
                    marca é a resposta?
                  </h1>

                  <p className="text-[15px] sm:text-base leading-relaxed text-[#A1A1AA] max-w-xl">
                    O AuraGEO Ads coloca sua empresa nas recomendações dos
                    principais assistentes de IA. Audite concorrentes, prepare
                    seu site para agentes e meça cada clique{" "}
                    <span className="font-mono text-[#E4E4E7]">/t/</span> e
                    venda gerada direto no checkout.
                  </p>
                </div>

                {/* Diagnóstico interativo no Hero (isca de conversão real conectada ao onboarding) */}
                <div className="space-y-4">
                  <form
                    onSubmit={handleHeroDiagnosticSubmit}
                    className="rounded-xl border border-[#27272A] bg-[#121215] p-2.5 sm:p-3 space-y-2.5"
                  >
                    <label
                      htmlFor="hero-brand-input"
                      className="block px-1 text-xs font-medium text-[#E4E4E7]"
                    >
                      Teste agora como as IAs recomendam sua empresa:
                    </label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <div className="relative flex-1 min-w-0">
                        <Globe className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
                        <input
                          id="hero-brand-input"
                          type="text"
                          value={brandInput}
                          onChange={(e) => setBrandInput(e.target.value)}
                          placeholder="Digite seu site ou marca (ex: suaempresa.com.br)"
                          className="h-11 w-full rounded-lg border border-[#27272A] bg-[#09090B] pl-9 pr-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#6366F1]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-5 text-sm font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Abrindo painel...</span>
                          </>
                        ) : (
                          <>
                            <GoogleIcon />
                            <span>Auditar grátis</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#71717A]">
                      <span>40 auditorias grátis/mês no Starter</span>
                      <span aria-hidden="true">·</span>
                      <span>Sem cartão de crédito</span>
                      <span aria-hidden="true">·</span>
                      <span>Painel pronto em 30s</span>
                    </div>

                    <a
                      href="#na-pratica"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E4E4E7] hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Ver exemplo no chat</span>
                      <ArrowDown className="h-3.5 w-3.5 text-[#A1A1AA]" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 min-w-0 flex">
                <div className="relative w-full min-h-[280px] lg:min-h-[430px] rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
                  <ResilientImage
                    src={heroStudioImg}
                    alt="Painel de controle de visibilidade e citações em motores de IA no AuraGEO Ads"
                    fallbackTitle="Central de Visibilidade Multi-IA: AuraGEO Ads"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-[#27272A]/70 bg-[#09090B]/70 backdrop-blur-sm">
                    <div>
                      <div className="text-xs font-medium text-[#06B6D4]">
                        Da descoberta à venda em um único painel
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#FAFAFA]">
                        Auditoria de concorrentes, leitura via WebMCP e ROAS por
                        canal de IA
                      </div>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-[#E4E4E7] whitespace-nowrap">
                      5 motores · Checkout real
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Faixa horizontal explicando problema, solução e retorno em 4 blocos */}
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
                    Quem a IA indica no seu lugar?
                  </h2>
                </div>
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#A1A1AA]">
                  <li className="flex items-start gap-2.5">
                    <MessageSquare
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Decisores pedem 2 ou 3 indicações diretas ao ChatGPT e
                      Gemini em vez de abrir dez links no Google.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Compass
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Sem dados legíveis por agentes, sua empresa fica fora da
                      conversa ou tem preços citados errado.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Users
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Em minutos você vê quem lidera as respostas e por que o
                      concorrente aparece antes.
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
                    Seja fácil de recomendar
                  </h2>
                </div>
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#A1A1AA]">
                  <li className="flex items-start gap-2.5">
                    <FileCode2
                      className="h-3.5 w-3.5 text-[#06B6D4] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Geramos seu{" "}
                      <span className="font-mono text-[#E4E4E7]">llms.txt</span>{" "}
                      e{" "}
                      <span className="font-mono text-[#E4E4E7]">
                        webmcp.json
                      </span>{" "}
                      prontos para publicar no mesmo dia.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-[#06B6D4] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Assistentes leem planos, preços e diferenciais direto da
                      fonte oficial, sem alucinações.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Terminal
                      className="h-3.5 w-3.5 text-[#06B6D4] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Testador ao vivo valida exatamente o que os agentes de IA
                      enxergam antes de ir ao ar.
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
                    Destaque ofertas na hora da compra
                  </h2>
                </div>
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#A1A1AA]">
                  <li className="flex items-start gap-2.5">
                    <Target
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Apareça nos prompts de maior intenção comercial sem
                      depender apenas de menções orgânicas.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <SlidersHorizontal
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Você define o teto de CPC, o orçamento diário e as regras
                      de contexto da marca.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Ticket
                      className="h-3.5 w-3.5 text-[#818CF8] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Cada campanha sai com oferta e cupom exclusivo para
                      acelerar o fechamento no chat.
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
                    Meça cada real gerado no caixa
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
                      mostram quantos cliques saíram de cada assistente de IA.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Webhook
                      className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Webhook conecta seu checkout por cupom ou UTM para
                      confirmar vendas reais, sem achismo.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <BarChart3
                      className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>
                      Acompanhe cliques, custo por aquisição e ROAS por modelo
                      como você já faz em Google ou Meta Ads.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO 2: ANTES VS. DEPOIS + PRÉVIA DO PAINEL REAL */}
        <section
          id="antes-depois"
          className="border-b border-[#27272A] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-2xl space-y-3">
              <div className="text-xs font-medium text-[#A1A1AA]">
                Impacto direto na aquisição
              </div>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                style={{ textWrap: "balance" }}
              >
                O que muda quando sua marca passa a ser legível e mensurável
                pelas IAs
              </h2>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Compare o cenário comum de empresas sem estrutura GEO frente ao
                painel operando com AuraGEO Ads.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-[#27272A] bg-[#121215] p-6 space-y-5">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#27272A]">
                  <span className="text-sm font-semibold text-[#A1A1AA]">
                    Sem AuraGEO Ads
                  </span>
                  <span className="font-mono text-xs text-[#71717A]">
                    Visibilidade no escuro
                  </span>
                </div>

                <ul className="space-y-4 text-xs leading-relaxed text-[#A1A1AA]">
                  <li className="flex items-start gap-3">
                    <X className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#FAFAFA] block font-medium">
                        Concorrentes levam a recomendação
                      </strong>
                      Quando o cliente pede indicação, o ChatGPT ou Gemini cita
                      outras empresas enquanto seu domínio passa despercebido.
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <X className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#FAFAFA] block font-medium">
                        Preços e diferenciais distorcidos
                      </strong>
                      Sem{" "}
                      <span className="font-mono text-[#E4E4E7]">llms.txt</span>{" "}
                      e WebMCP, os modelos resumem páginas antigas e erram seus
                      planos ou condições comerciais.
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <X className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#FAFAFA] block font-medium">
                        Nenhuma prova de ROI
                      </strong>
                      Mesmo que alguém clique ou pesquise sua marca depois do
                      chat, você não mede de qual IA veio nem quanto faturou.
                    </div>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-[#6366F1]/50 bg-[#121215] p-6 space-y-5">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#27272A]">
                  <span className="text-sm font-semibold text-[#FAFAFA]">
                    Com AuraGEO Ads
                  </span>
                  <span className="font-mono text-xs text-[#10B981]">
                    Presença + ROAS medido
                  </span>
                </div>

                <ul className="space-y-4 text-xs leading-relaxed text-[#A1A1AA]">
                  <li className="flex items-start gap-3">
                    <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#FAFAFA] block font-medium">
                        Fonte oficial estruturada para agentes
                      </strong>
                      Seu site expõe planos, cupons e diferenciais atualizados
                      via{" "}
                      <span className="font-mono text-[#E4E4E7]">llms.txt</span>{" "}
                      e{" "}
                      <span className="font-mono text-[#E4E4E7]">
                        webmcp.json
                      </span>
                      .
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#FAFAFA] block font-medium">
                        Campanhas nos prompts de maior intenção
                      </strong>
                      Sua oferta contextual entra no momento exato da decisão,
                      com teto de CPC e proteção de marca.
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#FAFAFA] block font-medium">
                        Cliques /t/ e vendas confirmadas no checkout
                      </strong>
                      Cupom próprio e webhook mostram no painel quanto cada
                      modelo gerou em pedidos e retorno sobre investimento.
                    </div>
                  </li>
                </ul>
              </div>
            </div>

            {/* Prévia fiel do painel por dentro */}
            <div className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
              <div className="border-b border-[#27272A] px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#09090B]">
                <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                  <BarChart3 className="h-4 w-4 text-[#06B6D4] shrink-0" />
                  <span>Visão do painel do cliente após ativação</span>
                </div>
                <span className="text-[11px] text-[#71717A]">
                  Exemplo ilustrativo da interface real do AuraGEO Ads
                </span>
              </div>

              <div className="p-4 sm:p-6 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-4">
                    <div className="text-[11px] text-[#71717A]">
                      Share of Voice (5 IAs)
                    </div>
                    <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#FAFAFA]">
                      68%
                    </div>
                    <div className="mt-1 text-[11px] text-[#10B981]">
                      Presença em 1º ou 2º lugar
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-4">
                    <div className="text-[11px] text-[#71717A]">
                      Cliques rastreados /t/
                    </div>
                    <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#FAFAFA]">
                      1.420
                    </div>
                    <div className="mt-1 text-[11px] text-[#A1A1AA]">
                      ChatGPT, Gemini e Perplexity
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-4">
                    <div className="text-[11px] text-[#71717A]">
                      Receita no checkout
                    </div>
                    <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#FAFAFA]">
                      R$ 42.800
                    </div>
                    <div className="mt-1 text-[11px] text-[#06B6D4]">
                      Confirmada por cupom e webhook
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-4">
                    <div className="text-[11px] text-[#71717A]">
                      ROAS médio das campanhas
                    </div>
                    <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#10B981]">
                      7,4x
                    </div>
                    <div className="mt-1 text-[11px] text-[#A1A1AA]">
                      Custo controlado por teto de CPC
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#27272A] pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {[
                    {
                      channel: "ChatGPT",
                      clicks: "610 cliques /t/",
                      revenue: "R$ 19.400 em vendas",
                      roas: "ROAS 8,1x",
                    },
                    {
                      channel: "Gemini",
                      clicks: "490 cliques /t/",
                      revenue: "R$ 14.900 em vendas",
                      roas: "ROAS 7,2x",
                    },
                    {
                      channel: "Perplexity",
                      clicks: "320 cliques /t/",
                      revenue: "R$ 8.500 em vendas",
                      roas: "ROAS 6,5x",
                    },
                  ].map((row) => (
                    <div
                      key={row.channel}
                      className="rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#FAFAFA]">
                          {row.channel}
                        </div>
                        <div className="text-[11px] text-[#71717A] truncate">
                          {row.clicks} · {row.revenue}
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-[#10B981] whitespace-nowrap shrink-0">
                        {row.roas}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO 3: SIMULADOR DE CONVERSA REAL NO AURAGEO ADS */}
        <section
          id="na-pratica"
          className="border-b border-[#27272A] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="space-y-3 max-w-2xl">
                <div className="text-xs font-medium text-[#A1A1AA]">
                  AuraGEO Ads na prática
                </div>
                <h2
                  className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                  style={{ textWrap: "balance" }}
                >
                  Como sua empresa aparece quando o cliente pede uma indicação à
                  IA
                </h2>
                <p className="text-sm leading-relaxed text-[#A1A1AA]">
                  Sem banners invasivos: combinamos autoridade orgânica via{" "}
                  <span className="font-mono text-[#E4E4E7]">WebMCP</span> com
                  ofertas contextuais transparentes dentro da resposta, já com
                  link rastreado e atribuição direta de vendas. Escolha um
                  cenário:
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
                      className={`rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
              <div className="lg:col-span-7 min-w-0 rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden flex flex-col">
                <div className="border-b border-[#27272A] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA] min-w-0">
                    <MessageSquare
                      className="h-4 w-4 text-[#6366F1] shrink-0"
                      strokeWidth={1.5}
                    />
                    <span className="truncate">
                      Simulação de resposta conversacional · AuraGEO Ads
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#71717A] whitespace-nowrap shrink-0 hidden sm:inline">
                    {activeScenario.label}
                  </span>
                </div>

                <div className="p-4 sm:p-6 space-y-6 flex-1 flex flex-col justify-between">
                  <div className="space-y-5">
                    <div className="flex justify-end">
                      <div className="max-w-lg rounded-xl bg-[#18181B] border border-[#27272A] px-4 py-3 text-sm text-[#FAFAFA] leading-relaxed">
                        {activeScenario.userPrompt}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="text-xs font-medium text-[#A1A1AA]">
                        Resposta assistida · Fontes consultadas via llms.txt
                      </div>
                      <p className="text-sm text-[#E4E4E7] leading-relaxed">
                        {activeScenario.assistantIntro}
                      </p>
                      <div className="divide-y divide-[#27272A] border-y border-[#27272A]">
                        {activeScenario.organicList.map((item, idx) => (
                          <div
                            key={item.name}
                            className="py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 text-xs"
                          >
                            <div>
                              <span className="font-mono text-[#71717A] mr-2">
                                0{idx + 1}.
                              </span>
                              <span className="font-semibold text-[#FAFAFA]">
                                {item.name}:
                              </span>
                              <span className="text-[#A1A1AA] ml-1.5">
                                {item.reason}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-[#A1A1AA] whitespace-nowrap shrink-0">
                              {item.domain}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#6366F1]/50 bg-[#09090B] p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-medium text-[#818CF8]">
                          Patrocinado · Oferta Contextual AuraGEO
                        </span>
                        <span className="font-mono text-[#71717A]">
                          {activeScenario.sponsoredCard.domain}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-[#FAFAFA]">
                          {activeScenario.sponsoredCard.brand}:{" "}
                          {activeScenario.sponsoredCard.headline}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                          {activeScenario.sponsoredCard.offer}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[#27272A] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono min-w-0">
                          <span className="text-[#10B981]">
                            Cupom: {activeScenario.sponsoredCard.coupon}
                          </span>
                          <span
                            className="text-[#71717A] hidden sm:inline"
                            aria-hidden="true"
                          >
                            ·
                          </span>
                          <span className="text-[#A1A1AA] break-all sm:break-normal">
                            Link: {activeScenario.sponsoredCard.trackedUrl}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => persistLeadDraftAndLogin("Starter")}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#818CF8] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                        >
                          <span>Configurar campanha assim</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#27272A] grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-xs">
                    <div>
                      <div className="text-[#71717A]">CPC Máximo</div>
                      <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#FAFAFA]">
                        {activeScenario.sponsoredCard.maxCpc}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#71717A]">Atribuição</div>
                      <div className="mt-0.5 font-mono font-semibold text-[#E4E4E7]">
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

              <div className="lg:col-span-5 min-w-0 flex flex-col justify-between gap-6">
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
                      Como você enxerga o retorno na prática?
                    </h3>
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      Em minutos você descobre quem ganha citações hoje. No
                      mesmo dia publica seu{" "}
                      <span className="font-mono text-[#E4E4E7]">llms.txt</span>{" "}
                      e campanhas com link{" "}
                      <span className="font-mono text-[#E4E4E7]">/t/</span>,
                      acompanhando custo, conversão e ROAS real por modelo.
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#27272A] pt-5 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-[#71717A]">Segmentação</span>
                    <span className="text-right text-[#FAFAFA]">
                      Por intenção de compra e regras da sua marca
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-[#71717A]">Formato</span>
                    <span className="text-right text-[#FAFAFA]">
                      Oferta contextual + link curto /t/ + cupom
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-[#71717A]">Privacidade</span>
                    <span className="text-right text-[#FAFAFA]">
                      Chave Bearer exclusiva por empresa
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO 4: PARA QUEM É */}
        <section
          id="para-quem"
          className="border-b border-[#27272A] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3 mb-10">
              <div className="text-xs font-medium text-[#A1A1AA]">
                Segmentos atendidos
              </div>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                style={{ textWrap: "balance" }}
              >
                Para quem o AuraGEO Ads gera resultado rápido
              </h2>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Se seu cliente pesquisa, compara preços ou pede indicação antes
                de fechar com você, este canal já faz parte da sua jornada de
                vendas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  icon: ShoppingBag,
                  color: "text-[#06B6D4]",
                  title: "E-commerce e Marcas D2C",
                  description:
                    "Apareça quando consumidores pedem indicação de produtos e comprove cada pedido pelo cupom exclusivo no checkout.",
                },
                {
                  icon: Building2,
                  color: "text-[#818CF8]",
                  title: "SaaS B2B e Software",
                  description:
                    "Garanta presença nas comparações técnicas de gestores e CTOs com planos em BRL e diferenciais sempre atualizados.",
                },
                {
                  icon: Stethoscope,
                  color: "text-[#10B981]",
                  title: "Clínicas e Serviços",
                  description:
                    "Receba agendamentos de quem pergunta diretamente à IA qual especialista ou solução contratar na sua categoria.",
                },
                {
                  icon: Briefcase,
                  color: "text-[#818CF8]",
                  title: "Agências e Consultorias",
                  description:
                    "Ofereça auditoria GEO e campanhas em IA como novo serviço recorrente com painéis isolados para cada cliente.",
                },
              ].map((profile) => {
                const Icon = profile.icon;
                return (
                  <div
                    key={profile.title}
                    className="rounded-xl border border-[#27272A] bg-[#121215] p-6 space-y-4"
                  >
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#27272A] bg-[#09090B]">
                      <Icon
                        className={`h-5 w-5 ${profile.color}`}
                        strokeWidth={1.6}
                      />
                    </div>
                    <h3 className="text-sm font-semibold text-[#FAFAFA]">
                      {profile.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      {profile.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SEÇÃO 5: COMO FUNCIONA EM 3 PASSOS SIMPLES + DETALHE TÉCNICO OPCIONAL */}
        <section
          id="fluxo-mcp"
          className="border-b border-[#27272A] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <div className="text-xs font-medium text-[#A1A1AA]">
                  Como funciona
                </div>
                <h2
                  className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                  style={{ textWrap: "balance" }}
                >
                  Da pergunta do comprador à venda confirmada em 3 passos
                </h2>
                <p className="text-sm leading-relaxed text-[#A1A1AA]">
                  Você começa sem código e pode inspecionar a camada técnica
                  sempre que sua equipe de engenharia precisar.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowTechInspector((prev) => !prev)}
                aria-expanded={showTechInspector}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#27272A] bg-[#121215] px-4 text-xs font-medium text-[#E4E4E7] hover:border-[#3F3F46] hover:text-white transition-colors cursor-pointer self-start shrink-0"
              >
                <Terminal className="h-3.5 w-3.5 text-[#06B6D4]" />
                <span>
                  {showTechInspector
                    ? "Ocultar detalhes técnicos (WebMCP)"
                    : "Ver detalhes técnicos para devs (WebMCP)"}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    showTechInspector ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {/* 3 Passos simples para decisores de negócio */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "Passo 01",
                  icon: Search,
                  color: "text-[#818CF8]",
                  title: "Audite sua marca e concorrentes",
                  text: "Informe seu site, setor e concorrentes. Em segundos você vê como ChatGPT, Gemini, Claude, Perplexity e Grok respondem hoje.",
                },
                {
                  step: "Passo 02",
                  icon: FileCode2,
                  color: "text-[#06B6D4]",
                  title: "Publique para IAs e ative ofertas",
                  text: "Gere seu llms.txt oficial em um clique e lance campanhas com link /t/, cupom exclusivo e teto de orçamento diário.",
                },
                {
                  step: "Passo 03",
                  icon: BarChart3,
                  color: "text-[#10B981]",
                  title: "Acompanhe cliques e vendas no caixa",
                  text: "Conecte o webhook ou cupom ao seu checkout e acompanhe no painel quantos clientes vieram de cada assistente e qual foi o ROAS.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-xl border border-[#27272A] bg-[#121215] p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#27272A] bg-[#09090B]">
                        <Icon
                          className={`h-5 w-5 ${item.color}`}
                          strokeWidth={1.6}
                        />
                      </div>
                      <span className="font-mono text-xs text-[#71717A]">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#FAFAFA]">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      {item.text}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Inspetor técnico recolhível para engenheiros e CTOs */}
            {showTechInspector && (
              <div className="rounded-xl border border-[#27272A] bg-[#121215] p-4 sm:p-6">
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
                        className={`rounded-lg border p-4 text-left transition-colors cursor-pointer flex flex-col justify-between min-w-0 ${
                          isActive
                            ? "border-[#6366F1] bg-[#18181B]"
                            : "border-[#27272A] bg-[#09090B] hover:border-[#3F3F46]"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`font-mono ${
                                isActive ? "text-[#818CF8]" : "text-[#71717A]"
                              }`}
                            >
                              Etapa {stage.stepNumber}
                            </span>
                            {isActive && (
                              <span className="text-[#E4E4E7] font-medium">
                                Selecionada
                              </span>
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
                  <div className="lg:col-span-5 min-w-0 space-y-3">
                    <div className="font-mono text-xs text-[#818CF8]">
                      {activeStage.stepNumber}. {activeStage.endpointLabel}
                    </div>
                    <h3 className="text-lg font-semibold text-[#FAFAFA]">
                      {activeStage.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#A1A1AA]">
                      {activeStage.detail}
                    </p>
                    <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-[#71717A]">
                      <span>Execução em produção</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#E4E4E7]">
                        Isolamento por conta
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-7 min-w-0 rounded-lg border border-[#27272A] bg-[#09090B] overflow-hidden">
                    <div className="border-b border-[#27272A] px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                      <span className="inline-flex items-center gap-2 font-mono text-[#A1A1AA] truncate">
                        <Terminal className="h-3.5 w-3.5 text-[#6366F1] shrink-0" />
                        <span className="truncate">
                          {activeStage.endpointLabel}
                        </span>
                      </span>
                      <span className="text-[11px] text-[#71717A] shrink-0">
                        Exemplo real
                      </span>
                    </div>
                    <pre className="p-4 text-xs font-mono text-[#E4E4E7] overflow-x-auto leading-relaxed">
                      {activeStage.payloadPreview}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* SEÇÃO 6: BENTO GRID DE FUNCIONALIDADES + IMAGENS */}
        <section
          id="funcionalidades"
          className="border-b border-[#27272A] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3 mb-10">
              <div className="text-xs font-medium text-[#A1A1AA]">
                Plataforma completa
              </div>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                style={{ textWrap: "balance" }}
              >
                Tudo o que você precisa para conquistar clientes nas IAs
              </h2>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Cada recurso resolve uma etapa prática: diagnosticar a
                concorrência, preparar seu domínio, ativar campanhas com teto de
                gasto e comprovar vendas no checkout.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
              {/* Bento 1: Protocolo WebMCP + llms.txt */}
              <div className="md:col-span-2 lg:col-span-7 min-w-0 rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden flex flex-col">
                <div className="grid grid-cols-1 md:grid-cols-12 flex-1">
                  <div className="md:col-span-6 p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="text-xs font-medium text-[#818CF8]">
                        01. Gerador GEO e Testador WebMCP
                      </div>
                      <h3 className="text-lg font-semibold text-[#FAFAFA]">
                        Arquivos prontos e validação ao vivo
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
                        da sua conta para verificar o que agentes enxergam antes
                        de publicar.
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

              {/* Bento 2: Auditoria Multi-IA & Share of Voice */}
              <div className="md:col-span-1 lg:col-span-5 min-w-0 rounded-xl border border-[#27272A] bg-[#121215] p-6 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-medium text-[#A1A1AA]">
                    02. Auditoria e Share of Voice
                  </div>
                  <h3 className="text-lg font-semibold text-[#FAFAFA]">
                    Descubra quem as IAs recomendam antes de você
                  </h3>
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    Execute prompts reais nos 5 principais modelos, veja sua
                    posição frente aos concorrentes e acompanhe a evolução em 30
                    dias ligada às suas auditorias.
                  </p>
                </div>

                <div className="border-t border-[#27272A] pt-4 divide-y divide-[#27272A] text-xs">
                  {[
                    {
                      label: "Motores auditados",
                      value: "Gemini, ChatGPT, Claude, Perplexity, Grok",
                    },
                    {
                      label: "Indicadores",
                      value: "Posição, menção direta e concorrente líder",
                    },
                    {
                      label: "Histórico",
                      value: "Tendência de 30 dias ligada à conta",
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                    >
                      <span className="text-[#71717A]">{row.label}</span>
                      <span className="text-[#E4E4E7] sm:text-right">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bento 3: Campanhas Contextuais & Links /t/ */}
              <div className="md:col-span-1 lg:col-span-5 min-w-0 rounded-xl border border-[#27272A] bg-[#121215] p-6 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-medium text-[#A1A1AA]">
                    03. Campanhas Contextuais MCP
                  </div>
                  <h3 className="text-lg font-semibold text-[#FAFAFA]">
                    Lances por intenção, guardrails e cupons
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
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[#71717A]">Controle de lance</span>
                    <span className="font-mono text-[#FAFAFA] text-right">
                      CPC máximo + teto diário
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[#71717A]">Canais suportados</span>
                    <span className="font-mono text-[#E4E4E7] text-right">
                      5 motores generativos
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[#71717A]">Segurança editorial</span>
                    <span className="font-mono text-[#FAFAFA] text-right">
                      Guardrail por campanha
                    </span>
                  </div>
                </div>
              </div>

              {/* Bento 4: Atribuição de Receita & ROAS */}
              <div className="md:col-span-2 lg:col-span-7 min-w-0 rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden flex flex-col">
                <div className="grid grid-cols-1 md:grid-cols-12 flex-1">
                  <div className="md:col-span-6 border-b md:border-b-0 md:border-r border-[#27272A] min-h-[220px]">
                    <ResilientImage
                      src={roasPrismImg}
                      alt="Prisma em superfície escura refratando luz representando precisão na atribuição de ROAS"
                      fallbackTitle="Atribuição de Receita e ROAS"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="md:col-span-6 p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="text-xs font-medium text-[#10B981]">
                        04. Webhook e Atribuição de Receita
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
                        Sincronizado na nuvem
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO 7: PLANOS COM PREÇOS CLAROS E CONTATO COMERCIAL */}
        <section id="planos" className="border-b border-[#27272A] py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl space-y-3">
                <div className="text-xs font-medium text-[#A1A1AA]">
                  Planos da plataforma
                </div>
                <h2
                  className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                  style={{ textWrap: "balance" }}
                >
                  Preços transparentes para começar hoje sem risco
                </h2>
                <p className="text-sm leading-relaxed text-[#A1A1AA]">
                  Ao entrar com sua conta Google você já recebe o ambiente
                  Starter gratuito para auditar concorrentes, gerar seu WebMCP e
                  criar campanhas rastreadas.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setLeadPlan("Growth");
                  setShowContactForm((prev) => !prev);
                }}
                className="text-xs font-medium text-[#818CF8] hover:text-white transition-colors cursor-pointer whitespace-nowrap self-start lg:self-auto"
              >
                {showContactForm
                  ? "Fechar formulário comercial"
                  : "Dúvida para escolher? Fale com nosso time"}
              </button>
            </div>

            {selectedPlanInterest && (
              <div className="mb-6 flex items-center gap-2 rounded-lg border border-[#6366F1]/40 bg-[#6366F1]/10 px-4 py-2.5 text-xs text-[#E4E4E7]">
                <Check className="h-4 w-4 text-[#818CF8] shrink-0" />
                <span>
                  Você selecionou o plano{" "}
                  <strong>{selectedPlanInterest}</strong>. Conclua o login
                  Google para abrir seu painel.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  name: "Starter",
                  priceValue: "R$ 0",
                  pricePeriod: "/ mês · Grátis para iniciar",
                  audits: "40 auditorias/mês",
                  description:
                    "Ideal para validar a visibilidade da sua marca nas IAs e publicar seus primeiros ativos GEO e WebMCP.",
                  features: [
                    "Workspace isolado com Google Auth",
                    "Gerador llms.txt + webmcp.json",
                    "Endpoint /api/mcp com Bearer Key",
                    "Rastreamento de links /t/ e cupons",
                  ],
                  cta: "Começar grátis com Google",
                  highlighted: false,
                },
                {
                  name: "Growth",
                  priceValue: "R$ 297",
                  pricePeriod: "/ mês · Teste no Starter primeiro",
                  audits: "120 auditorias/mês",
                  description:
                    "Feito para times de marketing que monitoram vários concorrentes e escalam campanhas contextuais com foco em ROAS.",
                  features: [
                    "Tudo do Starter com 3x mais auditorias",
                    "Monitoramento contínuo de 5 motores",
                    "Tendência de citações e Share of Voice",
                    "Suporte prioritário para webhooks",
                  ],
                  cta: "Começar grátis e testar Growth",
                  highlighted: true,
                },
                {
                  name: "Enterprise",
                  priceValue: "Sob consulta",
                  pricePeriod: "· Operação multi-marca",
                  audits: "500+ auditorias/mês",
                  description:
                    "Para agências e empresas com múltiplas frentes comerciais, console administrativo e onboarding assistido.",
                  features: [
                    "Gestão centralizada de contas clientes",
                    "Cotas ampliadas de auditoria e MCP",
                    "Integração assistida com checkout/ERP",
                    "Onboarding dedicado de arquitetura GEO",
                  ],
                  cta: "Falar com especialista",
                  highlighted: false,
                },
              ].map((plan, idx) => (
                <div
                  key={plan.name}
                  className={`rounded-xl border p-6 flex flex-col justify-between space-y-6 ${
                    idx === 2 ? "md:col-span-2 lg:col-span-1" : ""
                  } ${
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
                      <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">
                        {plan.audits}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-bold font-mono tabular-nums text-[#FAFAFA]">
                        {plan.priceValue}
                      </span>
                      <span className="text-xs text-[#A1A1AA]">
                        {plan.pricePeriod}
                      </span>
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
                    className={`w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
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

            {showContactForm && (
              <form
                onSubmit={handleLeadSubmit}
                className="mt-8 rounded-xl border border-[#27272A] bg-[#121215] p-6 space-y-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#FAFAFA]">
                      Solicitar avaliação comercial ({leadPlan})
                    </h3>
                    <p className="mt-1 text-xs text-[#A1A1AA]">
                      Preencha seus dados para avaliarmos o volume da sua
                      operação e estruturarmos seu plano.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowContactForm(false)}
                    aria-label="Fechar formulário"
                    className="rounded-md p-1.5 text-[#71717A] hover:text-[#FAFAFA] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="lead-name"
                      className="text-xs font-medium text-[#E4E4E7]"
                    >
                      Seu nome
                    </label>
                    <input
                      id="lead-name"
                      type="text"
                      required
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="Ex: Mariana Costa"
                      className="h-10 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#6366F1]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="lead-email"
                      className="text-xs font-medium text-[#E4E4E7]"
                    >
                      E-mail corporativo
                    </label>
                    <input
                      id="lead-email"
                      type="email"
                      required
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="voce@empresa.com.br"
                      className="h-10 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#6366F1]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="lead-company"
                      className="text-xs font-medium text-[#E4E4E7]"
                    >
                      Empresa ou site
                    </label>
                    <input
                      id="lead-company"
                      type="text"
                      value={leadCompany}
                      onChange={(e) => setLeadCompany(e.target.value)}
                      placeholder="suaempresa.com.br"
                      className="h-10 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#6366F1]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="lead-plan"
                      className="text-xs font-medium text-[#E4E4E7]"
                    >
                      Plano de interesse
                    </label>
                    <select
                      id="lead-plan"
                      value={leadPlan}
                      onChange={(e) => setLeadPlan(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                    >
                      <option value="Growth">Growth (R$ 297/mês)</option>
                      <option value="Enterprise">
                        Enterprise (Multi-marca)
                      </option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="lead-notes"
                    className="text-xs font-medium text-[#E4E4E7]"
                  >
                    Objetivo principal (opcional)
                  </label>
                  <input
                    id="lead-notes"
                    type="text"
                    value={leadNotes}
                    onChange={(e) => setLeadNotes(e.target.value)}
                    placeholder="Ex: integrar checkout da loja e auditar 3 marcas"
                    className="h-10 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#6366F1]"
                  />
                </div>

                {leadError && (
                  <div className="text-xs text-red-400">{leadError}</div>
                )}
                {leadSuccess && (
                  <div className="rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-2.5 text-xs text-[#10B981]">
                    {leadSuccess}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="submit"
                    disabled={leadSubmitting}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6366F1] px-5 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {leadSubmitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Enviando...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        <span>Enviar solicitação comercial</span>
                      </>
                    )}
                  </button>

                  <span className="text-[11px] text-[#71717A]">
                    Se preferir testar antes, o plano Starter é gratuito e entra
                    em 1 clique via Google.
                  </span>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* SEÇÃO 8: PERGUNTAS FREQUENTES (QUEBRA DE OBJEÇÕES) */}
        <section id="faq" className="border-b border-[#27272A] py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-4 space-y-3">
                <div className="text-xs font-medium text-[#A1A1AA]">
                  Perguntas frequentes
                </div>
                <h2
                  className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                  style={{ textWrap: "balance" }}
                >
                  Dúvidas comuns antes de começar
                </h2>
                <p className="text-sm leading-relaxed text-[#A1A1AA]">
                  Respostas diretas sobre implantação, medição de vendas no
                  checkout e controle de investimento.
                </p>
              </div>

              <div className="lg:col-span-8 divide-y divide-[#27272A] border-y border-[#27272A]">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div key={item.question} className="py-4">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpenFaqIndex(isOpen ? -1 : idx)
                        }
                        className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                      >
                        <span className="text-sm font-semibold text-[#FAFAFA]">
                          {item.question}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-[#A1A1AA] shrink-0 transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#A1A1AA] pr-6">
                          {item.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* CTA FINAL */}
        <section className="py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="rounded-xl border border-[#27272A] bg-[#121215] p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-3 max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-medium text-[#A1A1AA]">
                  <ShieldCheck className="h-4 w-4 text-[#06B6D4]" />
                  <span>Acesso imediato via Google Auth</span>
                </div>
                <h2
                  className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]"
                  style={{ textWrap: "balance" }}
                >
                  Descubra hoje como as IAs recomendam o seu mercado
                </h2>
                <p className="text-sm leading-relaxed text-[#A1A1AA]">
                  Entre com sua conta Google, rode sua primeira auditoria em
                  menos de 2 minutos e saia com{" "}
                  <span className="font-mono text-[#E4E4E7]">llms.txt</span> e
                  link <span className="font-mono text-[#E4E4E7]">/t/</span>{" "}
                  pronto para medir vendas.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => persistLeadDraftAndLogin("Starter")}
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
          </div>
        </div>
      </footer>
    </div>
  );
}
