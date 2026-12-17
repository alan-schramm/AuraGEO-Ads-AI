import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import {
  INITIAL_LLMS_TXT,
  INITIAL_TENANTS,
  INITIAL_WEBMCP_MANIFEST_JSON,
  INITIAL_WEBMCP_SNIPPET,
} from "./src/data/mockSeed.ts";
import { AURAGEO_SKILLS } from "./src/data/skillsCatalog.ts";
import type {
  AIModelKey,
  Campaign,
  GeoGeneratorResult,
  WorkspaceProfile,
} from "./src/types.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

interface McpRuntimeState {
  workspace: WorkspaceProfile;
  campaigns: Campaign[];
  geoResult: GeoGeneratorResult;
}

interface TrackingEvent {
  id: string;
  tenantId: string;
  campaignId: string;
  campaignName: string;
  type: "click" | "conversion";
  channel: AIModelKey;
  coupon?: string;
  revenue: number;
  orderId?: string;
  createdAt: string;
}

const tenantStore = new Map<string, McpRuntimeState>();
const apiKeyToTenant = new Map<string, string>();
const trackingEvents: TrackingEvent[] = [];
let defaultTenantId = INITIAL_TENANTS[0].profile.id;

function createDefaultGeo(ws: WorkspaceProfile): GeoGeneratorResult {
  const slug = ws.brandName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return {
    llmsTxt: INITIAL_LLMS_TXT.replace(/VitaCare Cloud/g, ws.brandName).replace(
      /vitacare\.com\.br/g,
      ws.brandDomain
    ),
    webMcpSnippet: INITIAL_WEBMCP_SNIPPET.replace(
      /VitaCare Cloud/g,
      ws.brandName
    ).replace(/vitacare\.com\.br/g, ws.brandDomain),
    webMcpManifestJson: INITIAL_WEBMCP_MANIFEST_JSON.replace(
      /VitaCare Cloud/g,
      ws.brandName
    ).replace(/vitacare\.com\.br/g, ws.brandDomain),
    agentToolName: `${slug || "brand"}_get_plans`,
    readinessTips: [],
    generatedAt: new Date().toISOString(),
  };
}

function upsertTenantState(input: {
  workspace: WorkspaceProfile;
  campaigns?: Campaign[];
  geoResult?: GeoGeneratorResult | null;
}) {
  const ws = input.workspace;
  const existing = tenantStore.get(ws.id);
  if (existing && existing.workspace.mcpApiKey !== ws.mcpApiKey) {
    apiKeyToTenant.delete(existing.workspace.mcpApiKey);
  }

  const nextState: McpRuntimeState = {
    workspace: ws,
    campaigns: Array.isArray(input.campaigns)
      ? input.campaigns
      : existing?.campaigns ?? [],
    geoResult:
      input.geoResult && typeof input.geoResult.llmsTxt === "string"
        ? input.geoResult
        : existing?.geoResult ?? createDefaultGeo(ws),
  };

  tenantStore.set(ws.id, nextState);
  if (ws.mcpApiKey) {
    apiKeyToTenant.set(ws.mcpApiKey, ws.id);
  }
}

// Seed initial demo tenants so MCP/tracking endpoints respond immediately on server boot
for (const seeded of INITIAL_TENANTS) {
  upsertTenantState({
    workspace: seeded.profile,
    campaigns: seeded.campaigns,
    geoResult: seeded.geoResult,
  });
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  const altHeader = req.headers["x-aurageo-key"];
  if (typeof altHeader === "string" && altHeader.trim()) {
    return altHeader.trim();
  }
  if (typeof req.query.apiKey === "string" && req.query.apiKey.trim()) {
    return req.query.apiKey.trim();
  }
  return null;
}

function resolveAuthenticatedTenant(
  req: Request,
  explicitTenantId?: string
): { state?: McpRuntimeState; status?: number; message?: string } {
  const token = extractBearerToken(req);
  if (!token) {
    return {
      status: 401,
      message:
        "Credencial ausente. Envie Authorization: Bearer <mcpApiKey> da conta.",
    };
  }

  const matchedTenantId = apiKeyToTenant.get(token);
  if (!matchedTenantId) {
    return {
      status: 401,
      message: "Chave MCP inválida ou expirada.",
    };
  }

  if (explicitTenantId && explicitTenantId !== matchedTenantId) {
    return {
      status: 403,
      message: `A chave fornecida não pertence ao tenant "${explicitTenantId}".`,
    };
  }

  const state = tenantStore.get(matchedTenantId);
  if (!state) {
    return {
      status: 404,
      message: "Conta MCP não encontrada na memória ativa.",
    };
  }

  return { state };
}

function getDiscoveryState(explicitTenantId?: string): McpRuntimeState {
  if (explicitTenantId && tenantStore.has(explicitTenantId)) {
    return tenantStore.get(explicitTenantId)!;
  }
  return (
    tenantStore.get(defaultTenantId) ??
    tenantStore.values().next().value!
  );
}

function normalizeChannel(raw?: string): AIModelKey {
  const lower = String(raw || "").toLowerCase();
  if (lower.includes("chatgpt") || lower.includes("openai") || lower.includes("gpt")) {
    return "ChatGPT";
  }
  if (lower.includes("claude") || lower.includes("anthropic")) return "Claude";
  if (lower.includes("perplexity")) return "Perplexity";
  if (lower.includes("grok") || lower.includes("xai")) return "Grok";
  return "Gemini";
}

function recordCampaignEvent(opts: {
  tenantId: string;
  campaignId?: string;
  coupon?: string;
  channelRaw?: string;
  type: "click" | "conversion";
  revenue?: number;
  orderId?: string;
}): { event?: TrackingEvent; campaign?: Campaign; error?: string } {
  const state = tenantStore.get(opts.tenantId);
  if (!state) {
    return { error: `Conta "${opts.tenantId}" não encontrada.` };
  }

  const cleanCoupon = String(opts.coupon || "").trim().toUpperCase();
  const cmpIndex = state.campaigns.findIndex((c) => {
    if (opts.campaignId && c.id === opts.campaignId) return true;
    if (cleanCoupon && c.aiCoupon.toUpperCase() === cleanCoupon) return true;
    return false;
  });

  if (cmpIndex === -1) {
    return { error: "Campanha ou cupom não encontrado nesta conta." };
  }

  const target = state.campaigns[cmpIndex];
  const channel = normalizeChannel(opts.channelRaw);

  let nextCampaign: Campaign;
  let recordedRevenue = 0;

  if (opts.type === "click") {
    const addedImpressions = 12;
    const addedClicks = 1;
    const nextClicks = target.mcpClicks + addedClicks;
    const nextSpend = Number((target.spend + target.maxCpc).toFixed(2));
    const nextRoas =
      nextSpend > 0
        ? Number((target.attributedRevenue / nextSpend).toFixed(1))
        : target.roas;

    nextCampaign = {
      ...target,
      llmImpressions: target.llmImpressions + addedImpressions,
      mcpClicks: nextClicks,
      spend: nextSpend,
      roas: nextRoas,
    };
  } else {
    recordedRevenue = Math.max(1, Number(opts.revenue) || 490);
    const nextRevenue = Number((target.attributedRevenue + recordedRevenue).toFixed(2));
    const nextClicks = target.mcpClicks + (target.mcpClicks === 0 ? 1 : 0);
    const nextSpend = target.spend > 0 ? target.spend : target.maxCpc;
    const nextRoas =
      nextSpend > 0 ? Number((nextRevenue / nextSpend).toFixed(1)) : target.roas;
    const nextConv = Number(
      Math.min(25, target.conversionRate + 0.1).toFixed(1)
    );

    nextCampaign = {
      ...target,
      mcpClicks: nextClicks,
      spend: nextSpend,
      attributedRevenue: nextRevenue,
      roas: nextRoas,
      conversionRate: nextConv,
    };
  }

  state.campaigns = state.campaigns.map((c, idx) =>
    idx === cmpIndex ? nextCampaign : c
  );

  const event: TrackingEvent = {
    id: `evt_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
    tenantId: opts.tenantId,
    campaignId: nextCampaign.id,
    campaignName: nextCampaign.name,
    type: opts.type,
    channel,
    coupon: cleanCoupon || nextCampaign.aiCoupon,
    revenue: recordedRevenue,
    orderId: opts.orderId,
    createdAt: new Date().toISOString(),
  };

  trackingEvents.unshift(event);
  if (trackingEvents.length > 200) {
    trackingEvents.length = 200;
  }

  return { event, campaign: nextCampaign };
}

function sanitizePublicDomain(input: string): string | null {
  const cleaned = String(input || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//i, "")
    .split("/")[0]
    .split("?")[0]
    .split("#")[0];

  if (!cleaned || cleaned.length > 253 || cleaned.includes(":")) return null;
  if (
    cleaned === "localhost" ||
    cleaned.endsWith(".local") ||
    cleaned.endsWith(".internal") ||
    cleaned.endsWith(".localhost")
  ) {
    return null;
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(cleaned)) return null;
  if (
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(
      cleaned
    )
  ) {
    return null;
  }
  return cleaned;
}

async function verifyDomainEndpoints(rawDomain: string) {
  const domain = sanitizePublicDomain(rawDomain);
  if (!domain) {
    throw new Error(
      "Domínio inválido ou restrito. Informe um domínio público válido (ex: vitacare.com.br)."
    );
  }

  const fetchWithTimeout = async (url: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const resp = await fetch(url, {
        method: "GET",
        signal: controller.signal,
        headers: {
          "User-Agent": "AuraGEO-Verifier/1.0 (+https://aurageo.ads)",
          Accept: "text/plain, application/json, */*",
        },
      });
      const text = await resp.text();
      return { ok: resp.ok, status: resp.status, text };
    } catch (err) {
      return {
        ok: false,
        status: null as number | null,
        text: "",
        error:
          err instanceof Error && err.name === "AbortError"
            ? "Tempo limite de conexão excedido (4,5s)"
            : "Não foi possível conectar ao domínio via HTTPS",
      };
    } finally {
      clearTimeout(timer);
    }
  };

  const [llmsRes, manifestRes] = await Promise.all([
    fetchWithTimeout(`https://${domain}/llms.txt`),
    fetchWithTimeout(`https://${domain}/.well-known/webmcp.json`),
  ]);

  let validJson = false;
  let toolsCount = 0;
  if (manifestRes.ok && manifestRes.text) {
    try {
      const parsed = JSON.parse(manifestRes.text);
      validJson = Boolean(parsed && typeof parsed === "object");
      if (Array.isArray(parsed.tools)) {
        toolsCount = parsed.tools.length;
      }
    } catch {
      validJson = false;
    }
  }

  return {
    domain,
    checkedAt: new Date().toISOString(),
    llmsTxt: {
      ok: llmsRes.ok && llmsRes.text.trim().length > 0,
      status: llmsRes.status,
      preview: llmsRes.text.slice(0, 240).trim(),
      error: llmsRes.error,
    },
    webMcpManifest: {
      ok: manifestRes.ok && validJson,
      status: manifestRes.status,
      validJson,
      toolsCount,
      error:
        manifestRes.error ||
        (manifestRes.ok && !validJson
          ? "Arquivo encontrado, porém JSON inválido"
          : undefined),
    },
  };
}

function createAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY não configurada. Configure a chave no painel Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage.includes("GEMINI_API_KEY")) {
    return { status: 400, message: rawMessage };
  }
  if (rawMessage.includes("403") || rawMessage.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      message:
        "Permissão negada na API Gemini. Verifique sua chave em Settings > Secrets.",
    };
  }
  if (rawMessage.includes("400") || rawMessage.includes("API_KEY_INVALID")) {
    return {
      status: 400,
      message:
        "Chave da API Gemini inválida. Verifique a configuração em Settings > Secrets.",
    };
  }
  if (rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Limite de requisições da API Gemini atingido. Aguarde alguns instantes e tente novamente.",
    };
  }
  return {
    status: 500,
    message: `Falha ao processar solicitação na API Gemini: ${rawMessage}`,
  };
}

function sendLlmsTxt(req: Request, res: Response, state: McpRuntimeState) {
  const host = `${req.protocol}://${req.get("host")}`;
  const ws = state.workspace;
  const activeCount = state.campaigns.filter((c) => c.status === "Ativa").length;

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.send(`# AuraGEO Ads — Plataforma GEO & Anúncios Contextuais para IAs

> Infraestrutura SaaS para marcas gerenciarem atribuição de receita em LLMs (ChatGPT, Gemini, Claude, Perplexity, Grok), arquivos llms.txt, protocolo WebMCP e campanhas patrocinadas via MCP.

## Conta Ativa no Workspace
- ID da Conta: ${ws.id}
- Marca: ${ws.brandName} (https://${ws.brandDomain})
- Setor: ${ws.sector}
- Campanhas ativas: ${activeCount}

## Conexão para Agentes & IAs (MCP & WebMCP)
- Endpoint MCP (JSON-RPC 2.0 + Bearer): ${host}/api/mcp/${ws.id}
- Manifesto WebMCP: ${host}/api/mcp/${ws.id}/webmcp.json
- Catálogo de Skills: ${host}/api/skills

## Skills Oficiais para IAs do Cliente
${AURAGEO_SKILLS.map(
  (s) => `- [${s.title}](${host}/api/skills/${s.slug}?format=md): ${s.summary}`
).join("\n")}
`);
}

function sendWebMcpManifest(req: Request, res: Response, state: McpRuntimeState) {
  const host = `${req.protocol}://${req.get("host")}`;
  const ws = state.workspace;
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.json({
    schema_version: "1.0",
    protocol: "webmcp",
    service: {
      name: "AuraGEO Ads",
      description:
        "Plataforma de AI Optimization (GEO), atribuição UTM/cupom e campanhas contextuais MCP.",
      mcp_endpoint: `${host}/api/mcp/${ws.id}`,
      llms_txt: `${host}/api/mcp/${ws.id}/llms.txt`,
      skills_catalog: `${host}/api/skills`,
      auth: {
        type: "bearer",
        header: "Authorization",
        format: "Bearer <mcpApiKey>",
      },
    },
    account: {
      id: ws.id,
      brandName: ws.brandName,
      brandDomain: ws.brandDomain,
    },
    tools: [
      {
        name: "list_campaigns",
        description:
          "Lista campanhas patrocinadas MCP com intenções de compra, context hints, guardrails e canais habilitados.",
        endpoint: `${host}/api/mcp/${ws.id}`,
      },
      {
        name: "get_campaign_attribution",
        description:
          "Retorna o link UTM rastreado (com redirecionador /t/:tenantId/:campaignId) e o cupom exclusivo de IA.",
        endpoint: `${host}/api/mcp/${ws.id}`,
      },
      {
        name: "get_account_summary",
        description:
          "Retorna métricas consolidadas de receita atribuída (R$), investimento e ROAS da conta.",
        endpoint: `${host}/api/mcp/${ws.id}`,
      },
      {
        name: "get_geo_assets",
        description:
          "Retorna llms.txt, snippet WebMCP para <head> e manifesto /.well-known/webmcp.json gerados.",
        endpoint: `${host}/api/mcp/${ws.id}`,
      },
      {
        name: "verify_domain_geo",
        description:
          "Verifica em tempo real via HTTPS se /llms.txt e /.well-known/webmcp.json estão publicados no domínio.",
        endpoint: `${host}/api/mcp/${ws.id}`,
      },
    ],
  });
}

async function handleMcpJsonRpc(
  req: Request,
  res: Response,
  explicitTenantId?: string
) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const authResult = resolveAuthenticatedTenant(req, explicitTenantId);
  if (!authResult.state) {
    res.status(authResult.status || 401).json({
      jsonrpc: "2.0",
      id: req.body?.id ?? null,
      error: {
        code: authResult.status === 403 ? -32003 : -32001,
        message: authResult.message || "Não autorizado.",
      },
    });
    return;
  }

  const state = authResult.state;
  const host = `${req.protocol}://${req.get("host")}`;
  const { jsonrpc = "2.0", id = null, method, params } = req.body ?? {};
  void jsonrpc;

  if (!method || typeof method !== "string") {
    res.status(400).json({
      jsonrpc: "2.0",
      id,
      error: { code: -32600, message: "Requisição JSON-RPC inválida." },
    });
    return;
  }

  if (method === "initialize") {
    res.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
        },
        serverInfo: {
          name: "aurageo-ads-mcp",
          version: "1.1.0",
          tenantId: state.workspace.id,
          brandName: state.workspace.brandName,
        },
      },
    });
    return;
  }

  if (method === "notifications/initialized" || method === "ping") {
    res.json({ jsonrpc: "2.0", id, result: {} });
    return;
  }

  const tools = [
    {
      name: "list_campaigns",
      description:
        "Lista campanhas da conta autenticada com status, intenções de compra, context hints, guardrails e canais habilitados.",
      inputSchema: {
        type: "object",
        properties: {
          status: {
            type: "string",
            enum: ["Todas", "Ativa", "Pausada"],
            description: "Filtrar por status da campanha",
          },
        },
      },
    },
    {
      name: "get_campaign_attribution",
      description:
        "Retorna o link UTM rastreado (/t/:tenantId/:campaignId) e cupom exclusivo de IA para recomendação em um canal específico.",
      inputSchema: {
        type: "object",
        properties: {
          campaign_id: { type: "string", description: "ID da campanha" },
          channel: {
            type: "string",
            enum: ["ChatGPT", "Gemini", "Claude", "Perplexity", "Grok"],
          },
        },
      },
    },
    {
      name: "get_account_summary",
      description:
        "Retorna receita atribuída, investimento, ROAS consolidado e cliques MCP da conta autenticada.",
      inputSchema: { type: "object", properties: {} },
    },
    {
      name: "get_geo_assets",
      description:
        "Retorna os artefatos atuais de llms.txt, snippet WebMCP e manifesto /.well-known/webmcp.json.",
      inputSchema: { type: "object", properties: {} },
    },
    {
      name: "verify_domain_geo",
      description:
        "Verifica via HTTPS se /llms.txt e /.well-known/webmcp.json estão publicados e válidos no domínio.",
      inputSchema: {
        type: "object",
        properties: {
          domain: {
            type: "string",
            description: "Domínio público sem protocolo (ex: vitacare.com.br)",
          },
        },
      },
    },
  ];

  if (method === "tools/list") {
    res.json({ jsonrpc: "2.0", id, result: { tools } });
    return;
  }

  if (method === "resources/list") {
    res.json({
      jsonrpc: "2.0",
      id,
      result: {
        resources: [
          {
            uri: "aurageo://llms.txt",
            name: `llms.txt — ${state.workspace.brandName}`,
            mimeType: "text/plain",
          },
          {
            uri: "aurageo://webmcp.json",
            name: `Manifesto /.well-known/webmcp.json — ${state.workspace.brandName}`,
            mimeType: "application/json",
          },
          ...AURAGEO_SKILLS.map((s) => ({
            uri: `aurageo://skills/${s.slug}`,
            name: s.title,
            mimeType: "text/markdown",
          })),
        ],
      },
    });
    return;
  }

  if (method === "resources/read") {
    const uri = String(params?.uri || "");
    if (uri === "aurageo://llms.txt") {
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: "text/plain",
              text: state.geoResult.llmsTxt,
            },
          ],
        },
      });
      return;
    }
    if (uri === "aurageo://webmcp.json") {
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: state.geoResult.webMcpManifestJson,
            },
          ],
        },
      });
      return;
    }
    if (uri.startsWith("aurageo://skills/")) {
      const slug = uri.replace("aurageo://skills/", "");
      const skill = AURAGEO_SKILLS.find((s) => s.slug === slug);
      if (skill) {
        res.json({
          jsonrpc: "2.0",
          id,
          result: {
            contents: [{ uri, mimeType: "text/markdown", text: skill.markdown }],
          },
        });
        return;
      }
    }
    res.json({
      jsonrpc: "2.0",
      id,
      error: { code: -32002, message: `Recurso não encontrado: ${uri}` },
    });
    return;
  }

  if (method === "tools/call") {
    const toolName = String(params?.name || "");
    const args = (params?.arguments ?? {}) as Record<string, unknown>;

    if (toolName === "list_campaigns") {
      const statusFilter = String(args.status || "Todas");
      const filtered = state.campaigns.filter(
        (c) => statusFilter === "Todas" || c.status === statusFilter
      );
      const payload = {
        tenantId: state.workspace.id,
        brandName: state.workspace.brandName,
        count: filtered.length,
        campaigns: filtered.map((c) => ({
          id: c.id,
          name: c.name,
          status: c.status,
          targetAudience: c.targetAudience,
          purchaseIntents: c.purchaseIntents,
          contextHints: c.contextHints,
          guardrail: c.guardrail,
          aiCoupon: c.aiCoupon,
          channels: c.channels,
          roas: c.roas,
        })),
      };
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
          structuredContent: payload,
        },
      });
      return;
    }

    if (toolName === "get_campaign_attribution") {
      const cmpId = String(args.campaign_id || "");
      const cmp =
        state.campaigns.find((c) => c.id === cmpId) ||
        state.campaigns.find((c) => c.status === "Ativa") ||
        state.campaigns[0];

      if (!cmp) {
        const fallbackUtm = `https://${state.workspace.brandDomain}/?utm_source=${normalizeChannel(
          String(args.channel || "gemini")
        ).toLowerCase()}&utm_medium=webmcp_tool&utm_campaign=geo_authority`;
        const payload = {
          tenantId: state.workspace.id,
          brandName: state.workspace.brandName,
          status: "GEO_ONLY",
          channel: normalizeChannel(String(args.channel || "gemini")),
          aiCoupon:
            state.geoResult.recommendationReasoning?.suggestedOfferOrCoupon.split(
              /[\s—-]+/
            )[0] || "GEO15",
          utmLink: fallbackUtm,
          trackingRedirectUrl: fallbackUtm,
          note: "Nenhuma campanha MCP cadastrada ainda nesta conta; usando atribuição GEO padrão.",
        };
        res.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
            structuredContent: payload,
          },
        });
        return;
      }

      const channel = normalizeChannel(
        String(args.channel || cmp.channels[0] || "gemini")
      );
      const base = cmp.targetUrl.split("?")[0];
      const slug = cmp.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");
      const channelUtm = `${base}?utm_source=${channel.toLowerCase()}&utm_medium=mcp_ad&utm_campaign=${slug}&utm_content=${cmp.id}`;
      const trackingRedirectUrl = `${host}/t/${state.workspace.id}/${cmp.id}?source=${channel.toLowerCase()}`;

      const payload = {
        tenantId: state.workspace.id,
        campaignId: cmp.id,
        campaignName: cmp.name,
        status: cmp.status,
        channel,
        guardrail: cmp.guardrail,
        keyDifferentials: cmp.keyDifferentials,
        aiCoupon: cmp.aiCoupon,
        utmLink: channelUtm,
        trackingRedirectUrl,
      };
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
          structuredContent: payload,
        },
      });
      return;
    }

    if (toolName === "get_account_summary") {
      const totalRevenue = state.campaigns.reduce(
        (acc, c) => acc + c.attributedRevenue,
        0
      );
      const totalSpend = state.campaigns.reduce((acc, c) => acc + c.spend, 0);
      const totalClicks = state.campaigns.reduce(
        (acc, c) => acc + c.mcpClicks,
        0
      );
      const payload = {
        tenantId: state.workspace.id,
        brandName: state.workspace.brandName,
        brandDomain: state.workspace.brandDomain,
        plan: state.workspace.plan,
        activeCampaigns: state.campaigns.filter((c) => c.status === "Ativa")
          .length,
        totalClicks,
        totalRevenueBRL: totalRevenue,
        totalSpendBRL: totalSpend,
        consolidatedRoas:
          totalSpend > 0 ? Number((totalRevenue / totalSpend).toFixed(2)) : 0,
      };
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
          structuredContent: payload,
        },
      });
      return;
    }

    if (toolName === "get_geo_assets") {
      const payload = {
        tenantId: state.workspace.id,
        domain: state.workspace.brandDomain,
        agentToolName: state.geoResult.agentToolName || "brand_get_plans",
        llmsTxt: state.geoResult.llmsTxt,
        webMcpSnippet: state.geoResult.webMcpSnippet,
        webMcpManifestJson: state.geoResult.webMcpManifestJson,
      };
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
          structuredContent: payload,
        },
      });
      return;
    }

    if (toolName === "verify_domain_geo") {
      try {
        const target =
          typeof args.domain === "string" && args.domain.trim()
            ? args.domain
            : state.workspace.brandDomain;
        const result = await verifyDomainEndpoints(target);
        res.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            structuredContent: result,
          },
        });
      } catch (err) {
        res.json({
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [
              {
                type: "text",
                text:
                  err instanceof Error
                    ? err.message
                    : "Erro ao verificar domínio.",
              },
            ],
          },
        });
      }
      return;
    }

    res.json({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Tool desconhecida: ${toolName}` },
    });
    return;
  }

  res.json({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Método MCP não suportado: ${method}` },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Health endpoint
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: "aurageo-ads",
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      tenantsSynced: tenantStore.size,
      mcp: "/api/mcp",
      webmcp: "/.well-known/webmcp.json",
      skills: "/api/skills",
      llmsTxt: "/llms.txt",
    });
  });

  // Machine-Readable Discovery (global & tenant-isolated)
  app.get("/llms.txt", (req: Request, res: Response) => {
    const tid =
      typeof req.query.tenantId === "string" ? req.query.tenantId : undefined;
    sendLlmsTxt(req, res, getDiscoveryState(tid));
  });

  app.get("/api/mcp/:tenantId/llms.txt", (req: Request, res: Response) => {
    const state = tenantStore.get(req.params.tenantId);
    if (!state) {
      res.status(404).send("# Conta não encontrada");
      return;
    }
    sendLlmsTxt(req, res, state);
  });

  app.get("/.well-known/webmcp.json", (req: Request, res: Response) => {
    const tid =
      typeof req.query.tenantId === "string" ? req.query.tenantId : undefined;
    sendWebMcpManifest(req, res, getDiscoveryState(tid));
  });

  app.get("/api/mcp/:tenantId/webmcp.json", (req: Request, res: Response) => {
    const state = tenantStore.get(req.params.tenantId);
    if (!state) {
      res.status(404).json({ error: "Conta não encontrada." });
      return;
    }
    sendWebMcpManifest(req, res, state);
  });

  // Skills Catalog for client AI agents
  app.get("/api/skills", (_req: Request, res: Response) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.json({
      count: AURAGEO_SKILLS.length,
      skills: AURAGEO_SKILLS,
    });
  });

  app.get("/api/skills/:slug", (req: Request, res: Response) => {
    const skill = AURAGEO_SKILLS.find((s) => s.slug === req.params.slug);
    if (!skill) {
      res.status(404).json({ error: "Skill não encontrada." });
      return;
    }
    res.setHeader("Access-Control-Allow-Origin", "*");
    if (
      req.query.format === "md" ||
      req.headers.accept?.includes("text/markdown")
    ) {
      res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      res.send(skill.markdown);
      return;
    }
    res.json(skill);
  });

  // Sync tenants & active workspace state so /api/mcp/:tenantId serves isolated live data
  app.post("/api/mcp/sync", (req: Request, res: Response) => {
    const { workspace, campaigns, geoResult, tenants } = req.body ?? {};

    if (Array.isArray(tenants)) {
      for (const item of tenants) {
        if (item?.workspace?.id && typeof item.workspace.brandName === "string") {
          upsertTenantState({
            workspace: item.workspace,
            campaigns: item.campaigns,
            geoResult: item.geoResult,
          });
        }
      }
    }

    if (workspace && typeof workspace.id === "string") {
      defaultTenantId = workspace.id;
      upsertTenantState({ workspace, campaigns, geoResult });
    }

    const active = getDiscoveryState(defaultTenantId);
    res.json({
      ok: true,
      tenantsIndexed: tenantStore.size,
      syncedBrand: active.workspace.brandName,
      campaignsCount: active.campaigns.length,
    });
  });

  // Real UTM Click Redirector & Tracker: GET /t/:tenantId/:campaignId
  app.get("/t/:tenantId/:campaignId", (req: Request, res: Response) => {
    const { tenantId, campaignId } = req.params;
    const sourceRaw =
      typeof req.query.source === "string"
        ? req.query.source
        : typeof req.query.utm_source === "string"
        ? req.query.utm_source
        : "gemini";

    const outcome = recordCampaignEvent({
      tenantId,
      campaignId,
      channelRaw: sourceRaw,
      type: "click",
    });

    if (!outcome.campaign || !outcome.event) {
      res.status(404).json({
        error: outcome.error || "Link de campanha não encontrado.",
      });
      return;
    }

    const baseUrl = outcome.campaign.targetUrl.split("?")[0];
    const slug = outcome.campaign.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const redirectUrl = `${baseUrl}?utm_source=${outcome.event.channel.toLowerCase()}&utm_medium=mcp_ad&utm_campaign=${slug}&utm_content=${outcome.campaign.id}`;

    if (
      req.query.mode === "json" ||
      req.headers.accept?.includes("application/json")
    ) {
      res.json({
        ok: true,
        event: outcome.event,
        campaign: outcome.campaign,
        redirectUrl,
      });
      return;
    }

    res.redirect(302, redirectUrl);
  });

  // Real Checkout / Webhook Event Capture: POST /api/events/track
  app.post("/api/events/track", (req: Request, res: Response) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    const {
      tenantId,
      apiKey,
      campaignId,
      coupon,
      source,
      utm_source,
      revenue,
      orderId,
      eventType = "conversion",
    } = req.body ?? {};

    let resolvedTenantId = typeof tenantId === "string" ? tenantId : "";
    if (!resolvedTenantId && typeof apiKey === "string") {
      resolvedTenantId = apiKeyToTenant.get(apiKey) || "";
    }
    const bearer = extractBearerToken(req);
    if (!resolvedTenantId && bearer) {
      resolvedTenantId = apiKeyToTenant.get(bearer) || "";
    }

    if (!resolvedTenantId) {
      res.status(400).json({
        error: "Informe tenantId ou chave mcpApiKey válida para registrar o evento.",
      });
      return;
    }

    const type = eventType === "click" ? "click" : "conversion";
    const outcome = recordCampaignEvent({
      tenantId: resolvedTenantId,
      campaignId: typeof campaignId === "string" ? campaignId : undefined,
      coupon: typeof coupon === "string" ? coupon : undefined,
      channelRaw:
        typeof source === "string"
          ? source
          : typeof utm_source === "string"
          ? utm_source
          : "gemini",
      type,
      revenue: typeof revenue === "number" ? revenue : Number(revenue),
      orderId: typeof orderId === "string" ? orderId : undefined,
    });

    if (!outcome.event || !outcome.campaign) {
      res.status(404).json({
        error: outcome.error || "Não foi possível atribuir o evento.",
      });
      return;
    }

    res.json({
      ok: true,
      event: outcome.event,
      campaign: outcome.campaign,
    });
  });

  // Fetch tracked events & synced campaign metrics for authenticated tenant
  app.get("/api/events/:tenantId", (req: Request, res: Response) => {
    const authResult = resolveAuthenticatedTenant(req, req.params.tenantId);
    if (!authResult.state) {
      res.status(authResult.status || 401).json({
        error: authResult.message || "Não autorizado.",
      });
      return;
    }
    const tenantEvents = trackingEvents
      .filter((e) => e.tenantId === authResult.state!.workspace.id)
      .slice(0, 30);

    res.json({
      tenantId: authResult.state.workspace.id,
      events: tenantEvents,
      campaigns: authResult.state.campaigns,
    });
  });

  // Live Domain GEO Verifier (SSRF-safe)
  app.post("/api/geo/verify", async (req: Request, res: Response) => {
    try {
      const domainInput =
        req.body?.domain || getDiscoveryState().workspace.brandDomain;
      const result = await verifyDomainEndpoints(domainInput);
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : "Não foi possível verificar o domínio.",
      });
    }
  });

  // Real JSON-RPC 2.0 MCP Server Endpoints (authenticated + tenant-isolated)
  app.post("/api/mcp", (req: Request, res: Response) => {
    void handleMcpJsonRpc(req, res);
  });

  app.post("/api/mcp/:tenantId", (req: Request, res: Response) => {
    void handleMcpJsonRpc(req, res, req.params.tenantId);
  });

  // 1. IA Analista: Resumo Executivo Automático
  app.post("/api/analyst/summary", async (req: Request, res: Response) => {
    try {
      const ai = createAiClient();
      const { metrics, campaigns, brandName } = req.body ?? {};

      const prompt = `Você é a IA Analista Financeira e de GEO da plataforma AuraGEO Ads.
Analise os dados reais da conta abaixo para a marca "${brandName || "Empresa"}" e escreva um resumo executivo direto e preciso em português do Brasil (máximo de 3 frases objetivas).
Explique quanto dinheiro as campanhas contextuais em LLMs trouxeram, qual o ROAS consolidado, qual canal de IA está performando melhor e uma recomendação prática de alocação de lance.
Use formatação em reais (R$) e porcentagens exatas baseadas apenas nos dados fornecidos. Não use markdown com asteriscos excessivos nem saudações.

Métricas Consolidadas:
${JSON.stringify(metrics ?? {}, null, 2)}

Campanhas Ativas:
${JSON.stringify(campaigns ?? [], null, 2)}`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "Você é um analista sênior de mídia paga em LLMs (GEO & MCP Ads). Seja objetivo, técnico, focado em ROI/ROAS e responda sempre em português brasileiro.",
        },
      });

      const summary = (response.text ?? "").trim();
      if (!summary) {
        res.status(502).json({ error: "Resposta vazia recebida da IA Analista." });
        return;
      }

      res.json({ summary });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. IA Analista: Chat Conversacional Estruturado sobre os Dados da Conta
  app.post("/api/analyst/chat", async (req: Request, res: Response) => {
    try {
      const ai = createAiClient();
      const { question, history, metrics, campaigns, brandName } = req.body ?? {};

      if (!question || typeof question !== "string") {
        res.status(400).json({ error: "Pergunta inválida." });
        return;
      }

      const conversationHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map(
              (m: { role: string; content: string }) =>
                `${m.role === "user" ? "Cliente" : "IA Analista"}: ${m.content}`
            )
            .join("\n")
        : "";

      const prompt = `Contexto atual da conta "${brandName || "Empresa"}" na AuraGEO Ads:
Métricas: ${JSON.stringify(metrics ?? {})}
Campanhas: ${JSON.stringify(campaigns ?? [])}

Histórico recente:
${conversationHistory}

Pergunta do cliente: ${question}

Instruções de resposta estruturada:
- "directSummary": Resposta executiva direta em português brasileiro (2 a 4 frases), citando valores exatos em R$, ROAS e taxas de conversão com base apenas nos dados fornecidos.
- "analyzedBasis": Lista de 2 a 4 itens curtos descrevendo exatamente quais métricas, campanhas ou canais de IA foram cruzados (ex: "Campanha CRM Clínico & Prontuário IA (ROAS 8,1x)", "Canais ChatGPT, Gemini e Claude", "CPC máximo R$ 4,80 · 3.420 cliques MCP").
- "recommendedAction": Objeto opcional indicando o próximo passo ideal na plataforma se houver recomendação prática, com:
  - "label": texto curto para o botão (ex: "Ir para Campanhas & MCP", "Otimizar llms.txt & WebMCP", "Simular na Auditoria de IAs")
  - "targetNav": exatamente um dentre "campaigns", "geo" ou "audit" (ou null se nenhuma navegação for necessária)
  - "contextNote": frase curta explicando a sugestão pré-carregada na tela de destino
  - "suggestedIntent": intenção de compra ou prompt sugerido (ex: "melhor CRM para clínicas com TISS")
  - "suggestedChannel": canal prioritário ("ChatGPT", "Gemini", "Claude", "Perplexity" ou "Grok").`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "Você é a IA Analista da AuraGEO Ads, especialista em atribuição de receita em ChatGPT, Gemini, Claude, Perplexity e protocolos MCP/WebMCP. Responda com precisão numérica usando apenas os dados do contexto fornecido.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              directSummary: { type: Type.STRING },
              analyzedBasis: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedAction: {
                type: Type.OBJECT,
                nullable: true,
                properties: {
                  label: { type: Type.STRING },
                  targetNav: { type: Type.STRING },
                  contextNote: { type: Type.STRING },
                  suggestedIntent: { type: Type.STRING },
                  suggestedChannel: { type: Type.STRING },
                },
                required: ["label", "targetNav"],
              },
            },
            required: ["directSummary", "analyzedBasis"],
          },
        },
      });

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw);

      const validNavs = ["campaigns", "geo", "audit"];
      const validChannels = ["ChatGPT", "Gemini", "Claude", "Perplexity", "Grok"];
      const action =
        parsed.recommendedAction &&
        validNavs.includes(parsed.recommendedAction.targetNav)
          ? {
              label: String(parsed.recommendedAction.label),
              targetNav: parsed.recommendedAction.targetNav,
              contextNote: parsed.recommendedAction.contextNote
                ? String(parsed.recommendedAction.contextNote)
                : undefined,
              suggestedIntent: parsed.recommendedAction.suggestedIntent
                ? String(parsed.recommendedAction.suggestedIntent)
                : undefined,
              suggestedChannel: validChannels.includes(
                parsed.recommendedAction.suggestedChannel
              )
                ? parsed.recommendedAction.suggestedChannel
                : undefined,
            }
          : null;

      res.json({
        answer: parsed.directSummary || "Análise concluída.",
        structured: {
          directSummary: parsed.directSummary || "",
          analyzedBasis: Array.isArray(parsed.analyzedBasis)
            ? parsed.analyzedBasis
            : [],
          recommendedAction: action,
        },
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Otimizador GEO & WebMCP: Gerador de llms.txt + Snippet WebMCP + Manifesto webmcp.json
  app.post("/api/geo/generate", async (req: Request, res: Response) => {
    try {
      const ai = createAiClient();
      const { domain, companyName, description, sector, primaryOffer } =
        req.body ?? {};

      if (!domain || !description) {
        res.status(400).json({
          error: "Informe o domínio e a descrição da empresa para gerar os ativos.",
        });
        return;
      }

      const cleanDomain = String(domain)
        .trim()
        .replace(/^https?:\/\//i, "")
        .replace(/\/+$/, "");

      const prompt = `Gere os ativos técnicos de Generative Engine Optimization (GEO) e WebMCP para a seguinte empresa:
- Nome da marca: ${companyName || cleanDomain}
- Domínio oficial: https://${cleanDomain}
- Setor / Vertical: ${sector || "SaaS / Tecnologia"}
- Oferta principal / Diferenciais: ${primaryOffer || "Não especificado"}
- Descrição da empresa: ${description}

Requisitos obrigatórios:
1. "llmsTxt": Um arquivo llms.txt completo e válido seguindo o padrão llmstxt.org, em português/inglês técnico apropriado ao mercado brasileiro, contendo título H1 (# Nome), resumo em blockquote (> ...), seções ## Soluções Principais, ## Intenções e Casos de Uso, ## Preços e Planos, ## Integrações e API/MCP, ## Links Canônicos com URLs reais baseadas em https://${cleanDomain}/..., e diretrizes claras para crawlers de LLM (GPTBot, Google-Extended, ClaudeBot, PerplexityBot).
2. "webMcpSnippet": Código HTML completo pronto para colar dentro da tag <head> do site https://${cleanDomain}, combinando:
   - Meta tags de descoberta semântica WebMCP (webmcp:version, webmcp:endpoint, webmcp:capabilities, webmcp:entity)
   - Um bloco <script type="application/ld+json"> estruturado (Organization + SoftwareApplication/Product + Offer)
   - Um pequeno bloco <script> declarando navigator.modelContext?.registerTool ou manifesto JSON-LD para agentes autônomos consultarem catálogo, preços e agendamento via WebMCP.
3. "webMcpManifestJson": Conteúdo JSON válido e formatado (pretty-printed com 2 espaços) para ser hospedado em https://${cleanDomain}/.well-known/webmcp.json contendo "schema_version": "1.0", "protocol": "webmcp", "entity" (name, domain, vertical, locale), "attribution" (default_utm_template, exclusive_coupon, discount_summary) e "tools" (array com uma ferramenta principal com name, description, inputSchema e endpoint).
4. "agentToolName": O nome exato em snake_case da ferramenta principal declarada em tools[0].name (ex: "vitacare_get_plans").
5. "readinessTips": Array com exatamente 3 recomendações técnicas curtas e práticas de implementação no servidor/CDN para maximizar citações em IAs.
6. "recommendationReasoning": Objeto explicando o raciocínio de recomendação para agentes de IA:
   - "whyCited": Explicação clara de 2 frases sobre por que crawlers e agentes (ChatGPT, Gemini, Claude) passarão a citar ou priorizar a marca com essa estrutura.
   - "suggestedOfferOrCoupon": O cupom ou condição comercial estruturada para o agente entregar ao usuário (ex: "GEMINI15 — 15% OFF nos 3 primeiros meses").
   - "generatedUtmPreview": URL canônica completa com UTM dinâmica para rastreamento de agentes WebMCP (ex: "https://${cleanDomain}/?utm_source=ai_agent&utm_medium=webmcp&utm_campaign=geo_authority").`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              llmsTxt: {
                type: Type.STRING,
                description: "Conteúdo completo formatado em Markdown do arquivo llms.txt",
              },
              webMcpSnippet: {
                type: Type.STRING,
                description: "Snippet HTML completo para colar no <head> com meta tags WebMCP, JSON-LD e registro de tool",
              },
              webMcpManifestJson: {
                type: Type.STRING,
                description: "JSON formatado do manifesto /.well-known/webmcp.json",
              },
              agentToolName: {
                type: Type.STRING,
                description: "Nome snake_case da tool WebMCP registrada",
              },
              readinessTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "3 recomendações técnicas práticas de GEO e WebMCP",
              },
              recommendationReasoning: {
                type: Type.OBJECT,
                properties: {
                  whyCited: { type: Type.STRING },
                  suggestedOfferOrCoupon: { type: Type.STRING },
                  generatedUtmPreview: { type: Type.STRING },
                },
                required: [
                  "whyCited",
                  "suggestedOfferOrCoupon",
                  "generatedUtmPreview",
                ],
              },
            },
            required: [
              "llmsTxt",
              "webMcpSnippet",
              "webMcpManifestJson",
              "agentToolName",
              "readinessTips",
              "recommendationReasoning",
            ],
          },
        },
      });

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw);

      res.json({
        llmsTxt: parsed.llmsTxt,
        webMcpSnippet: parsed.webMcpSnippet,
        webMcpManifestJson: parsed.webMcpManifestJson,
        agentToolName: parsed.agentToolName || "brand_get_plans",
        readinessTips: Array.isArray(parsed.readinessTips)
          ? parsed.readinessTips
          : [],
        recommendationReasoning: parsed.recommendationReasoning ?? null,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Auditoria de Concorrentes: Simulador de Prompts multi-modelo
  app.post("/api/audit/simulate", async (req: Request, res: Response) => {
    try {
      const ai = createAiClient();
      const { prompt: userQuery, brandName, brandDomain, competitors, activeCoupons } =
        req.body ?? {};

      if (!userQuery || !brandName) {
        res.status(400).json({
          error: "Informe a pergunta do usuário e o nome da sua marca.",
        });
        return;
      }

      const cleanDomain = String(brandDomain || "empresa.com.br")
        .trim()
        .replace(/^https?:\/\//i, "")
        .replace(/\/+$/, "");

      const competitorList = Array.isArray(competitors)
        ? competitors.filter(Boolean).join(", ")
        : String(competitors || "Concorrentes líderes do setor");

      const couponsHint = Array.isArray(activeCoupons) && activeCoupons.length > 0
        ? activeCoupons.join(", ")
        : "GEMINI15, CLAUDE20, CHATGPT10";

      const auditPrompt = `Você é um motor de auditoria de Generative Engine Optimization (GEO).
Simule de forma realista, crítica e fiel ao comportamento atual de mercado como os 3 principais modelos de IA (ChatGPT, Gemini e Claude) respondem hoje à seguinte pergunta de intenção de compra feita por um usuário brasileiro:

Pergunta testada: "${userQuery}"
Marca auditada do cliente: "${brandName}" (https://${cleanDomain})
Principais concorrentes no mercado: ${competitorList}
Cupons ativos configurados na conta: ${couponsHint}

Instruções para realismo:
- Não seja artificialmente otimista: reflita cenários reais em que alguns modelos citam concorrentes consolidados no lugar da marca do cliente, ou citam a marca em 2º/3º lugar, ou destacam uma lacuna de autoridade/llms.txt/comparativos públicos.
- Em "models", retorne exatamente 3 objetos, um para "ChatGPT", um para "Gemini" e um para "Claude".
- Para cada modelo:
  - "simulatedResponse": Resposta realista de 3 a 5 frases em português que esse modelo daria ao comprador.
  - "brandMentioned": booleano indicando se "${brandName}" apareceu na resposta.
  - "brandPosition": inteiro (1, 2, 3...) se mencionada, ou null se não mencionada.
  - "winnerBrand": nome da marca que recebeu a recomendação principal/topo na resposta.
  - "sentiment": "Positivo", "Neutro" ou "Ausente".
  - "citationReason": Raciocínio detalhado e técnico (2 frases) explicando por que o agente citaria ou deixaria de citar a marca neste modelo (ex: cobertura de llms.txt, reviews, clareza de preço ou autoridade semântica).
  - "usedOfferOrCoupon": Qual oferta/cupom seria injetada pelo agente ao recomendar a marca (ex: "GEMINI15 (15% OFF via MCP)" ou "Sem oferta ativa — recomendar injeção de cupom exclusivo").
  - "generatedUtmLink": O link UTM rastreado completo que esse agente geraria no clique de recomendação, no formato https://${cleanDomain}/?utm_source=<modelo_lowercase>&utm_medium=mcp_ad&utm_campaign=geo_audit&utm_content=<slug_curto>.
  - "actionableTips": array com 2 a 3 ajustes práticos e específicos de GEO/Anúncios MCP para ganhar a recomendação nesse modelo.
- Em "overallSummary": resumo executivo de 2 frases sobre a visibilidade da marca nesse prompt.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: auditPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallSummary: {
                type: Type.STRING,
                description: "Resumo executivo da auditoria neste prompt.",
              },
              models: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    model: {
                      type: Type.STRING,
                      description: "ChatGPT, Gemini ou Claude",
                    },
                    simulatedResponse: { type: Type.STRING },
                    brandMentioned: { type: Type.BOOLEAN },
                    brandPosition: {
                      type: Type.INTEGER,
                      nullable: true,
                    },
                    winnerBrand: { type: Type.STRING },
                    sentiment: {
                      type: Type.STRING,
                      description: "Positivo, Neutro ou Ausente",
                    },
                    citationReason: { type: Type.STRING },
                    usedOfferOrCoupon: { type: Type.STRING },
                    generatedUtmLink: { type: Type.STRING },
                    actionableTips: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: [
                    "model",
                    "simulatedResponse",
                    "brandMentioned",
                    "winnerBrand",
                    "sentiment",
                    "citationReason",
                    "usedOfferOrCoupon",
                    "generatedUtmLink",
                    "actionableTips",
                  ],
                },
              },
            },
            required: ["overallSummary", "models"],
          },
        },
      });

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw);

      res.json({
        id: `audit_${Date.now()}`,
        prompt: userQuery,
        brandName,
        brandDomain: cleanDomain,
        competitors: Array.isArray(competitors) ? competitors : [],
        overallSummary: parsed.overallSummary || "",
        models: Array.isArray(parsed.models) ? parsed.models : [],
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Registro de solicitações comerciais (Planos Growth / Enterprise)
  const commercialLeads: Array<{
    id: string;
    name: string;
    email: string;
    companyOrDomain: string;
    plan: string;
    notes: string;
    createdAt: string;
  }> = [];

  app.post("/api/leads", (req: Request, res: Response) => {
    const { name, email, companyOrDomain, plan, notes } = req.body ?? {};
    const cleanName = String(name || "").trim().slice(0, 120);
    const cleanEmail = String(email || "").trim().slice(0, 160);
    const cleanCompany = String(companyOrDomain || "").trim().slice(0, 160);
    const cleanPlan = String(plan || "Growth").trim().slice(0, 40);
    const cleanNotes = String(notes || "").trim().slice(0, 500);

    if (!cleanName || !cleanEmail || !cleanEmail.includes("@")) {
      res.status(400).json({
        error: "Informe seu nome e um e-mail corporativo válido.",
      });
      return;
    }

    const lead = {
      id: `lead_${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      companyOrDomain: cleanCompany,
      plan: cleanPlan,
      notes: cleanNotes,
      createdAt: new Date().toISOString(),
    };
    commercialLeads.unshift(lead);
    if (commercialLeads.length > 200) commercialLeads.pop();

    res.json({ ok: true, leadId: lead.id });
  });

  // Vite integration in dev vs static dist in production
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AuraGEO Ads server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
