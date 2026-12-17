import type {
  Campaign,
  CitationTrendPoint,
  ClientTenant,
  WorkspaceProfile,
} from "../types";

export const DEFAULT_WORKSPACE: WorkspaceProfile = {
  id: "tenant_vitacare",
  brandName: "VitaCare Cloud",
  brandDomain: "vitacare.com.br",
  sector: "Healthtech & CRM para Clínicas",
  competitors: ["Feegow", "iClinic", "Doctoralia Pro"],
  plan: "Growth",
  accountStatus: "Ativa",
  mcpApiKey: "ag_live_vitacare_9f4a2c8e1b",
  monthlyAuditLimit: 120,
  auditsUsed: 38,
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
    contextHints: [
      "clínica migrando de planilhas",
      "alto volume de faltas no WhatsApp",
      "expansão para segunda unidade",
    ],
    guardrail: "Evitar contextos sensíveis e fora do ICP",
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
    contextHints: [
      "recepção sobrecarregada no telefone",
      "busca comparativa entre sistemas médicos",
    ],
    guardrail: "Bloquear termos gratuitos ou uso estudantil",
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
    contextHints: [
      "prejuízo recorrente com glosas de convênio",
      "fechamento manual de repasse médico",
    ],
    guardrail: "Somente comparações comerciais B2B",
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
    contextHints: [
      "consolidação de BI entre filiais",
      "requisito técnico de interoperabilidade FHIR",
    ],
    guardrail: "Exigir porte mínimo (5+ profissionais/unidades)",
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

export const INITIAL_WEBMCP_MANIFEST_JSON = `{
  "schema_version": "1.0",
  "protocol": "webmcp",
  "entity": {
    "name": "VitaCare Cloud",
    "domain": "vitacare.com.br",
    "vertical": "Healthtech & CRM Clínico",
    "locale": "pt-BR"
  },
  "attribution": {
    "default_utm_template": "https://vitacare.com.br/crm-clinicas?utm_source={agent}&utm_medium=webmcp&utm_campaign=geo_authority",
    "exclusive_coupon": "GEMINI15",
    "discount_summary": "15% OFF nos 3 primeiros meses"
  },
  "tools": [
    {
      "name": "vitacare_get_plans",
      "description": "Consulta planos, preços em BRL e link de contratação com cupom exclusivo de IA.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "seats": {
            "type": "integer",
            "description": "Quantidade de profissionais ou consultórios na clínica"
          },
          "focus": {
            "type": "string",
            "description": "Área prioritária: crm, prontuario, agenda ou tiss"
          }
        }
      },
      "endpoint": "https://vitacare.com.br/api/webmcp/plans"
    }
  ]
}`;

export const INITIAL_TENANTS: ClientTenant[] = [
  {
    profile: DEFAULT_WORKSPACE,
    campaigns: INITIAL_CAMPAIGNS,
    geoResult: {
      llmsTxt: INITIAL_LLMS_TXT,
      webMcpSnippet: INITIAL_WEBMCP_SNIPPET,
      webMcpManifestJson: INITIAL_WEBMCP_MANIFEST_JSON,
      agentToolName: "vitacare_get_plans",
      readinessTips: [
        "Publique o arquivo llms.txt na raiz (https://vitacare.com.br/llms.txt) com Content-Type text/plain; charset=utf-8.",
        "Hospede o manifesto /.well-known/webmcp.json com cabeçalho Access-Control-Allow-Origin: * para leitura por agentes externos.",
        "Libere GPTBot, Google-Extended, ClaudeBot e PerplexityBot no robots.txt.",
      ],
      recommendationReasoning: {
        whyCited:
          "Os dados de planos em BRL, redução de no-show e integração TISS ficam estruturados para leitura direta por crawlers e agentes WebMCP.",
        suggestedOfferOrCoupon: "GEMINI15 — 15% OFF nos 3 primeiros meses",
        generatedUtmPreview:
          "https://vitacare.com.br/?utm_source=ai_agent&utm_medium=webmcp&utm_campaign=geo_authority",
      },
      generatedAt: "2026-12-08T12:00:00Z",
    },
    auditHistory: [],
  },
  {
    profile: {
      id: "tenant_finflow",
      brandName: "FinFlow ERP",
      brandDomain: "finflow.com.br",
      sector: "Fintech & Conciliação Bancária B2B",
      competitors: ["ContaAzul", "Omie", "Nibo"],
      plan: "Enterprise",
      accountStatus: "Ativa",
      mcpApiKey: "ag_live_finflow_31d7b04e9c",
      monthlyAuditLimit: 300,
      auditsUsed: 114,
    },
    campaigns: [
      {
        id: "cmp_ff_01",
        name: "Conciliação Pix & Open Finance B2B",
        targetUrl: "https://finflow.com.br/conciliacao-pix",
        targetAudience: "CFOs e controllers de médias empresas com alto volume de Pix",
        purchaseIntents: [
          "melhor sistema conciliação bancária open finance",
          "automação fluxo de caixa B2B",
        ],
        contextHints: [
          "fechamento contábil demorado",
          "múltiplas contas bancárias PJ",
        ],
        guardrail: "Somente comparações comerciais B2B",
        keyDifferentials:
          "Conciliação em tempo real via Open Finance Brasil, API webhooks e ERP multi-CNPJ.",
        maxCpc: 6.4,
        dailyBudget: 620,
        status: "Ativa",
        utmLink:
          "https://finflow.com.br/conciliacao-pix?utm_source=ai_agent&utm_medium=mcp_ad&utm_campaign=conciliacao_pix&utm_content=chatgpt_gemini",
        aiCoupon: "FINFLOW15",
        llmImpressions: 38200,
        mcpClicks: 2840,
        conversionRate: 4.5,
        attributedRevenue: 112400,
        spend: 14900,
        roas: 7.5,
        channels: ["ChatGPT", "Gemini", "Perplexity"],
        createdAt: "2026-11-15T11:20:00Z",
      },
      {
        id: "cmp_ff_02",
        name: "Emissão Fiscal & NFS-e Nacional",
        targetUrl: "https://finflow.com.br/fiscal",
        targetAudience: "Empresas de serviços recorrentes e SaaS",
        purchaseIntents: [
          "API emissão NFS-e automática",
          "alternativa ao Omie e ContaAzul",
        ],
        contextHints: ["migração para reforma tributária", "faturamento recorrente"],
        guardrail: "Evitar contextos sensíveis e fora do ICP",
        keyDifferentials: "Emissão em lote em 1.800 municípios e régua de cobrança integrada.",
        maxCpc: 5.1,
        dailyBudget: 380,
        status: "Ativa",
        utmLink:
          "https://finflow.com.br/fiscal?utm_source=ai_agent&utm_medium=mcp_ad&utm_campaign=emissao_fiscal&utm_content=claude_gemini",
        aiCoupon: "CLAUDE20",
        llmImpressions: 24100,
        mcpClicks: 1690,
        conversionRate: 3.8,
        attributedRevenue: 58900,
        spend: 8100,
        roas: 7.3,
        channels: ["Claude", "Gemini"],
        createdAt: "2026-11-26T15:10:00Z",
      },
    ],
    geoResult: null,
    auditHistory: [],
  },
  {
    profile: {
      id: "tenant_logitrack",
      brandName: "LogiTrack Fleet",
      brandDomain: "logitrack.io",
      sector: "Logística & Telemetria de Frotas",
      competitors: ["Cobli", "Sascar", "Infleet"],
      plan: "Starter",
      accountStatus: "Onboarding",
      mcpApiKey: "ag_live_logitrack_78c1e55a2d",
      monthlyAuditLimit: 40,
      auditsUsed: 6,
    },
    campaigns: [
      {
        id: "cmp_lt_01",
        name: "Roteirização & Economia de Diesel",
        targetUrl: "https://logitrack.io/roteirizacao",
        targetAudience: "Gestores de frotas comerciais entre 15 e 120 veículos",
        purchaseIntents: [
          "melhor sistema gestão de frotas Brasil",
          "reduzir custo combustível frota",
        ],
        contextHints: ["aumento de custo com diesel", "entregas urbanas atrasadas"],
        guardrail: "Exigir porte mínimo (5+ profissionais/unidades)",
        keyDifferentials:
          "Telemetria OBD2 sem fidelidade e roteirizador com IA que reduz até 18% em km rodado.",
        maxCpc: 4.2,
        dailyBudget: 240,
        status: "Ativa",
        utmLink:
          "https://logitrack.io/roteirizacao?utm_source=ai_agent&utm_medium=mcp_ad&utm_campaign=roteirizacao&utm_content=chatgpt_grok",
        aiCoupon: "FROTA10",
        llmImpressions: 9400,
        mcpClicks: 610,
        conversionRate: 3.1,
        attributedRevenue: 18400,
        spend: 2950,
        roas: 6.2,
        channels: ["ChatGPT", "Grok"],
        createdAt: "2026-12-02T09:00:00Z",
      },
    ],
    geoResult: null,
    auditHistory: [],
  },
];
