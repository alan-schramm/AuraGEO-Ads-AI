import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Health endpoint
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, service: "aurageo-ads" });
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

  // 2. IA Analista: Chat Conversacional sobre os Dados da Conta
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

Responda em português brasileiro, citando os números exatos das campanhas e métricas acima sempre que relevante. Seja direto, acionável e mantenha a resposta entre 2 e 5 frases ou uma lista curta clara.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "Você é a IA Analista da AuraGEO Ads, especialista em atribuição de receita em ChatGPT, Gemini, Claude, Perplexity e protocolos MCP/WebMCP. Responda com precisão numérica usando apenas os dados do contexto fornecido.",
        },
      });

      const answer = (response.text ?? "").trim();
      if (!answer) {
        res.status(502).json({ error: "Não foi possível gerar uma resposta." });
        return;
      }

      res.json({ answer });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Otimizador GEO & WebMCP: Gerador de llms.txt + Snippet WebMCP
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
3. "readinessTips": Array com exatamente 3 recomendações técnicas curtas e práticas de implementação no servidor/CDN para maximizar citações em IAs.`;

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
              readinessTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "3 recomendações técnicas práticas de GEO e WebMCP",
              },
            },
            required: ["llmsTxt", "webMcpSnippet", "readinessTips"],
          },
        },
      });

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw);

      res.json({
        llmsTxt: parsed.llmsTxt,
        webMcpSnippet: parsed.webMcpSnippet,
        readinessTips: Array.isArray(parsed.readinessTips)
          ? parsed.readinessTips
          : [],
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
      const { prompt: userQuery, brandName, brandDomain, competitors } =
        req.body ?? {};

      if (!userQuery || !brandName) {
        res.status(400).json({
          error: "Informe a pergunta do usuário e o nome da sua marca.",
        });
        return;
      }

      const competitorList = Array.isArray(competitors)
        ? competitors.filter(Boolean).join(", ")
        : String(competitors || "Concorrentes líderes do setor");

      const auditPrompt = `Você é um motor de auditoria de Generative Engine Optimization (GEO).
Simule de forma realista, crítica e fiel ao comportamento atual de mercado como os 3 principais modelos de IA (ChatGPT, Gemini e Claude) respondem hoje à seguinte pergunta de intenção de compra feita por um usuário brasileiro:

Pergunta testada: "${userQuery}"
Marca auditada do cliente: "${brandName}" (${brandDomain || "domínio não informado"})
Principais concorrentes no mercado: ${competitorList}

Instruções para realismo:
- Não seja artificialmente otimista: reflita cenários reais em que alguns modelos citam concorrentes consolidados no lugar da marca do cliente, ou citam a marca em 2º/3º lugar, ou destacam uma lacuna de autoridade/llms.txt/comparativos públicos.
- Em "models", retorne exatamente 3 objetos, um para "ChatGPT", um para "Gemini" e um para "Claude".
- Para cada modelo:
  - "simulatedResponse": Resposta realista de 3 a 5 frases em português que esse modelo daria ao comprador.
  - "brandMentioned": booleano indicando se "${brandName}" apareceu na resposta.
  - "brandPosition": inteiro (1, 2, 3...) se mencionada, ou null se não mencionada.
  - "winnerBrand": nome da marca que recebeu a recomendação principal/topo na resposta.
  - "sentiment": "Positivo", "Neutro" ou "Ausente".
  - "citationReason": explicação técnica curta do porquê o modelo tomou essa decisão (ex: densidade de menções em comparativos, presença de schema/llms.txt, reviews G2/ReclameAqui, ou falta de entidade estruturada).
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
        brandDomain: brandDomain || "",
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
