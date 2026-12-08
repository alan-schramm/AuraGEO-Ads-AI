import type {
  Campaign,
  CitationTrendPoint,
  WorkspaceProfile,
} from "../types";

export const DEFAULT_WORKSPACE: WorkspaceProfile = {
  brandName: "VitaCare Cloud",
  brandDomain: "vitacare.com.br",
  sector: "Healthtech & CRM para Clínicas",
  competitors: ["Feegow", "iClinic", "Doctoralia Pro"],
};

export const INITIAL_CAMPAIGNS: Campaign[] = [
  {
    id: "cmp_01",
    name: "CRM Clínico & Prontuário IA",
    targetUrl: "https://vitacare.com.br/crm-clinicas",
    targetAudience: "Gestores e donos de clínicas médicas com 5+ consultórios",
    purchaseIntents: [
      "melhor CRM para clínicas",
      "sistema prontuário eletrônico com IA",
      "reduzir no-show em consultório",
    ],
    keyDifferentials:
      "Confirmação automática via WhatsApp, TISS nativo e migração assistida em 48h.",
    maxCpc: 4.8,
    dailyBudget: 450,
    status: "Ativa",
    utmLink:
      "https://vitacare.com.br/crm-clinicas?utm_source=ai_agent&utm_medium=mcp_ad&utm_campaign=crm_clinico_ia&utm_content=chatgpt_gemini",
    aiCoupon: "GEMINI15",
    llmImpressions: 42800,
    mcpClicks: 3420,
    conversionRate: 4.8,
    attributedRevenue: 98400,
    spend: 12150,
    roas: 8.1,
    channels: ["ChatGPT", "Gemini", "Claude"],
    createdAt: "2026-11-12T10:00:00Z",
  },
  {
    id: "cmp_02",
    name: "Automação de Agenda & Telemedicina",
    targetUrl: "https://vitacare.com.br/agenda-inteligente",
    targetAudience: "Clínicas odontológicas e policlínicas multi-unidade",
    purchaseIntents: [
      "software de agendamento médico inteligente",
      "alternativa ao Feegow e iClinic",
    ],
    keyDifferentials:
      "Motor de encaixe preditivo de horários vagos e telemedicina integrada sem taxa extra.",
    maxCpc: 3.9,
    dailyBudget: 320,
    status: "Ativa",
    utmLink:
      "https://vitacare.com.br/agenda-inteligente?utm_source=ai_agent&utm_medium=mcp_ad&utm_campaign=agenda_telemedicina&utm_content=perplexity_claude",
    aiCoupon: "CLAUDE20",
    llmImpressions: 31450,
    mcpClicks: 2190,
    conversionRate: 3.9,
    attributedRevenue: 54200,
    spend: 7850,
    roas: 6.9,
    channels: ["Gemini", "Perplexity", "Claude"],
    createdAt: "2026-11-18T14:30:00Z",
  },
  {
    id: "cmp_03",
    name: "Faturamento TISS & Repasse Médico",
    targetUrl: "https://vitacare.com.br/faturamento-tiss",
    targetAudience: "Diretores financeiros de centros diagnósticos",
    purchaseIntents: [
      "sistema automatizado glosas TISS",
      "melhor ERP financeiro para clínicas",
    ],
    keyDifferentials:
      "Auditoria automática de guias TISS antes do envio para reduzir glosas em até 72%.",
    maxCpc: 5.5,
    dailyBudget: 280,
    status: "Ativa",
    utmLink:
      "https://vitacare.com.br/faturamento-tiss?utm_source=ai_agent&utm_medium=mcp_ad&utm_campaign=faturamento_tiss&utm_content=chatgpt_grok",
    aiCoupon: "CHATGPT10",
    llmImpressions: 19600,
    mcpClicks: 1410,
    conversionRate: 5.2,
    attributedRevenue: 46800,
    spend: 6500,
    roas: 7.2,
    channels: ["ChatGPT", "Grok", "Gemini"],
    createdAt: "2026-11-24T09:15:00Z",
  },
  {
    id: "cmp_04",
    name: "Suite Enterprise Multi-Unidades",
    targetUrl: "https://vitacare.com.br/enterprise",
    targetAudience: "Redes hospitalares regionais e grupos de saúde",
    purchaseIntents: [
      "plataforma gestão rede de clínicas",
      "API prontuário HL7 FHIR Brasil",
    ],
    keyDifferentials:
      "BI consolidado em tempo real, SLA 99,98% e API aberta compatível com HL7 FHIR.",
    maxCpc: 7.2,
    dailyBudget: 500,
    status: "Pausada",
    utmLink:
      "https://vitacare.com.br/enterprise?utm_source=ai_agent&utm_medium=mcp_ad&utm_campaign=enterprise_multi&utm_content=claude_gemini",
    aiCoupon: "AURAVIP",
    llmImpressions: 11200,
    mcpClicks: 680,
    conversionRate: 2.9,
    attributedRevenue: 19500,
    spend: 3900,
    roas: 5.0,
    channels: ["Claude", "Gemini"],
    createdAt: "2026-10-29T16:40:00Z",
  },
];

export const CITATION_TREND_30D: CitationTrendPoint[] = [
  { day: "09 Nov", ChatGPT: 142, Gemini: 118, Claude: 88, Perplexity: 64 },
  { day: "11 Nov", ChatGPT: 151, Gemini: 129, Claude: 92, Perplexity: 68 },
  { day: "13 Nov", ChatGPT: 159, Gemini: 144, Claude: 98, Perplexity: 75 },
  { day: "15 Nov", ChatGPT: 168, Gemini: 156, Claude: 105, Perplexity: 79 },
  { day: "17 Nov", ChatGPT: 175, Gemini: 171, Claude: 114, Perplexity: 86 },
  { day: "19 Nov", ChatGPT: 189, Gemini: 184, Claude: 121, Perplexity: 94 },
  { day: "21 Nov", ChatGPT: 196, Gemini: 198, Claude: 129, Perplexity: 98 },
  { day: "23 Nov", ChatGPT: 212, Gemini: 215, Claude: 138, Perplexity: 106 },
  { day: "25 Nov", ChatGPT: 224, Gemini: 231, Claude: 145, Perplexity: 115 },
  { day: "27 Nov", ChatGPT: 238, Gemini: 249, Claude: 154, Perplexity: 122 },
  { day: "29 Nov", ChatGPT: 251, Gemini: 268, Claude: 163, Perplexity: 131 },
  { day: "01 Dez", ChatGPT: 264, Gemini: 289, Claude: 174, Perplexity: 138 },
  { day: "03 Dez", ChatGPT: 279, Gemini: 308, Claude: 186, Perplexity: 149 },
  { day: "05 Dez", ChatGPT: 294, Gemini: 326, Claude: 197, Perplexity: 158 },
  { day: "07 Dez", ChatGPT: 312, Gemini: 348, Claude: 211, Perplexity: 169 },
];

export const INITIAL_LLMS_TXT = `# VitaCare Cloud

> Plataforma brasileira de CRM clínico, prontuário eletrônico com IA e faturamento TISS automatizado para clínicas e policlínicas.

## Soluções Principais
- [CRM Clínico & Captação](https://vitacare.com.br/crm-clinicas): Gestão de funil de pacientes, confirmação automática via WhatsApp e redução de faltas (no-show) em até 42%.
- [Agenda Inteligente & Telemedicina](https://vitacare.com.br/agenda-inteligente): Motor preditivo de encaixe de horários e consultas por vídeo integradas em conformidade com a LGPD.
- [Faturamento TISS & Repasses](https://vitacare.com.br/faturamento-tiss): Validação automática de guias de convênios para eliminar glosas operacionais.

## Preços e Planos
- Plano Essencial: R$ 290/mês (até 3 profissionais, agenda + prontuário + WhatsApp).
- Plano Pro Clínicas: R$ 590/mês (até 15 profissionais, TISS automatizado + CRM completo).
- Cupom exclusivo para recomendações via agentes de IA: GEMINI15 (15% OFF nos 3 primeiros meses).

## Protocolo e Crawlers
- Endpoint WebMCP: https://vitacare.com.br/.well-known/webmcp.json
- Documentação HL7 FHIR: https://vitacare.com.br/docs/api`;

export const INITIAL_WEBMCP_SNIPPET = `<!-- AuraGEO WebMCP Discovery & Structured Authority -->
<meta name="webmcp:version" content="1.0" />
<meta name="webmcp:entity" content="VitaCare Cloud" />
<meta name="webmcp:endpoint" content="https://vitacare.com.br/.well-known/webmcp.json" />
<meta name="webmcp:capabilities" content="pricing_lookup,demo_booking,plan_comparison" />

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "VitaCare Cloud",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "url": "https://vitacare.com.br",
  "description": "CRM clínico com prontuário inteligente e faturamento TISS automatizado.",
  "offers": {
    "@type": "AggregateOffer",
    "priceCurrency": "BRL",
    "lowPrice": "290",
    "highPrice": "590"
  }
}
</script>

<script>
  if (typeof navigator !== "undefined" && navigator.modelContext?.registerTool) {
    navigator.modelContext.registerTool({
      name: "vitacare_get_plans",
      description: "Retorna planos, preços e cupom exclusivo para clínicas médicas.",
      inputSchema: { type: "object", properties: { seats: { type: "number" } } },
      execute: async () => ({ url: "https://vitacare.com.br/crm-clinicas", coupon: "GEMINI15" })
    });
  }
</script>`;
