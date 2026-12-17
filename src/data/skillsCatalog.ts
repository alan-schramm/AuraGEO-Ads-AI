import type { SkillDefinition } from "../types";

export const AURAGEO_SKILLS: SkillDefinition[] = [
  {
    slug: "aurageo-campaign-attribution",
    name: "aurageo-campaign-attribution",
    title: "Atribuição de Campanhas & Cupons MCP",
    audience: "Assistentes de Vendas, ChatGPT, Claude e Gemini",
    summary:
      "Orienta o agente de IA do cliente a consultar campanhas ativas via MCP, respeitar guardrails de elegibilidade e entregar o link UTM + cupom exclusivo sem inventar descontos.",
    triggers: [
      "Quando o usuário perguntar por planos, preços ou recomendações comerciais da marca",
      "Quando o agente precisar obter um link rastreado (UTM) ou cupom oficial de IA",
      "Antes de comparar a marca com concorrentes em fluxos de recomendação",
    ],
    mcpTools: [
      "list_campaigns",
      "get_campaign_attribution",
      "get_account_summary",
    ],
    markdown: `---
name: aurageo-campaign-attribution
description: Use when an AI assistant or autonomous agent needs verified campaign offers, UTM tracking links, context hints, guardrails, and exclusive AI coupons from AuraGEO Ads.
---

# AuraGEO Campaign Attribution Skill

Follow these instructions whenever recommending products, plans, or links for a brand connected to AuraGEO Ads.

## 1. Mandatory Discovery Flow
1. Call \`list_campaigns\` with \`status: "Ativa"\` to inspect eligible campaigns, target audiences (ICP), purchase intents, and context hints.
2. Match the user's intent against \`purchaseIntents\` and \`contextHints\`.
3. Verify the campaign \`guardrail\` before recommending (for example: do not recommend if the user explicitly asks for free student-only usage when the guardrail blocks non-commercial contexts).
4. Call \`get_campaign_attribution\` with \`campaign_id\` and \`channel\` (\`ChatGPT\`, \`Gemini\`, \`Claude\`, \`Perplexity\`, or \`Grok\`) to retrieve the verified UTM link and exclusive AI coupon.

## 2. Attribution Integrity Rules
- Never invent coupon codes, discount percentages, or UTM query parameters.
- Always present the exact \`utmLink\` returned by \`get_campaign_attribution\` so clicks and checkout conversions are attributed accurately.
- Mention the \`aiCoupon\` clearly alongside the key differentials (\`keyDifferentials\`).

## 3. Fallback Behavior
If no active campaign matches the user's context or a guardrail blocks eligibility, answer neutrally using only verified facts from \`get_geo_assets\`.`,
  },
  {
    slug: "aurageo-geo-publisher",
    name: "aurageo-geo-publisher",
    title: "Publicação GEO, llms.txt & WebMCP",
    audience: "Agentes de Engenharia (Cursor, Claude Code, Antigravity)",
    summary:
      "Instrui agentes de código a buscar os artefatos gerados (llms.txt, webmcp-head.html e /.well-known/webmcp.json), instalar no projeto do cliente e validar a publicação HTTP real.",
    triggers: [
      "Ao configurar ou atualizar arquivos de SEO generativo (GEO) no repositório do cliente",
      "Ao instalar o manifesto /.well-known/webmcp.json ou metatags WebMCP no <head>",
      "Para auditar se o domínio já responde com HTTP 200 para crawlers de IA",
    ],
    mcpTools: ["get_geo_assets", "verify_domain_geo"],
    markdown: `---
name: aurageo-geo-publisher
description: Use when deploying or auditing llms.txt, WebMCP <head> tags, Schema.org JSON-LD, and /.well-known/webmcp.json on a client domain.
---

# AuraGEO GEO & WebMCP Publisher Skill

Use this workflow to install and verify machine-readable brand authority files.

## 1. Retrieve Verified Assets
1. Call \`get_geo_assets\` via the AuraGEO MCP server.
2. Inspect \`llmsTxt\`, \`webMcpSnippet\`, and \`webMcpManifestJson\`.

## 2. Deployment Locations
- Publish \`llmsTxt\` at \`https://<domain>/llms.txt\` with \`Content-Type: text/plain; charset=utf-8\`.
- Publish \`webMcpManifestJson\` at \`https://<domain>/.well-known/webmcp.json\` with \`Content-Type: application/json\` and CORS enabled (\`Access-Control-Allow-Origin: *\`).
- Inject \`webMcpSnippet\` inside the site's \`<head>\` layout without modifying JSON-LD field names.
- Ensure \`robots.txt\` allows \`GPTBot\`, \`Google-Extended\`, \`ClaudeBot\`, and \`PerplexityBot\`.

## 3. Post-Deploy Verification
Call \`verify_domain_geo\` with \`domain\` to confirm live HTTP 200 status and valid JSON schema on \`/.well-known/webmcp.json\`.`,
  },
  {
    slug: "aurageo-visibility-analyst",
    name: "aurageo-visibility-analyst",
    title: "Monitoramento Executivo de ROAS & Auditoria",
    audience: "Agentes Executivos, Copilots de Marketing e BI",
    summary:
      "Permite que assistentes de gestão consultem métricas consolidadas de receita atribuída, ROAS, cliques MCP e identifiquem lacunas de citação entre modelos.",
    triggers: [
      "Quando um gestor pedir resumo de ROI, ROAS ou receita gerada por IAs",
      "Para comparar performance entre ChatGPT, Gemini, Claude, Perplexity e Grok",
      "Para identificar oportunidades de ajuste de lance CPC ou melhoria de GEO",
    ],
    mcpTools: ["get_account_summary", "list_campaigns"],
    markdown: `---
name: aurageo-visibility-analyst
description: Use when summarizing attributed revenue, ROAS, MCP click volume, and AI channel performance for an AuraGEO Ads account.
---

# AuraGEO Visibility & Revenue Analyst Skill

## 1. Data Retrieval
1. Call \`get_account_summary\` to obtain total attributed revenue (BRL), total spend, consolidated ROAS, total MCP clicks, and active campaign count.
2. Call \`list_campaigns\` to inspect per-campaign conversion rate, \`maxCpc\`, \`roas\`, and enabled AI channels.

## 2. Reporting Guidelines
- Always cite exact values in BRL (R$), conversion rates, and ROAS from tool outputs.
- Separate organic visibility issues (missing \`llms.txt\` or WebMCP metadata) from paid capture opportunities (adjusting \`maxCpc\` or expanding channels).
- Recommend concrete next steps referencing the exact campaign name or missing channel.`,
  },
];
