import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Play,
  RefreshCw,
  Terminal,
} from "lucide-react";
import { CodeTerminal } from "../components/CodeTerminal";
import { AURAGEO_SKILLS } from "../data/skillsCatalog";
import type { WorkspaceProfile } from "../types";

interface IntegrationsViewProps {
  workspace: WorkspaceProfile;
  onRegenerateApiKey: () => void;
  onNotifyAction: (message: string) => void;
}

type McpTestPreset = {
  id: string;
  label: string;
  method: string;
  params: Record<string, unknown>;
};

const MCP_TEST_PRESETS: McpTestPreset[] = [
  {
    id: "tools_list",
    label: "tools/list",
    method: "tools/list",
    params: {},
  },
  {
    id: "list_campaigns",
    label: "tools/call · list_campaigns",
    method: "tools/call",
    params: { name: "list_campaigns", arguments: { status: "Ativa" } },
  },
  {
    id: "campaign_attribution",
    label: "tools/call · get_campaign_attribution",
    method: "tools/call",
    params: { name: "get_campaign_attribution", arguments: { channel: "Gemini" } },
  },
  {
    id: "account_summary",
    label: "tools/call · get_account_summary",
    method: "tools/call",
    params: { name: "get_account_summary", arguments: {} },
  },
  {
    id: "resources_list",
    label: "resources/list",
    method: "resources/list",
    params: {},
  },
];

export function IntegrationsView({
  workspace,
  onRegenerateApiKey,
  onNotifyAction,
}: IntegrationsViewProps) {
  const [selectedSkillSlug, setSelectedSkillSlug] = useState<string>(
    AURAGEO_SKILLS[0].slug
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [selectedPresetId, setSelectedPresetId] = useState<string>("tools_list");
  const [mcpLoading, setMcpLoading] = useState(false);
  const [mcpResponse, setMcpResponse] = useState<string>("");
  const [mcpError, setMcpError] = useState<string | null>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://aurageo.ads";

  const selectedSkill =
    AURAGEO_SKILLS.find((s) => s.slug === selectedSkillSlug) ?? AURAGEO_SKILLS[0];

  const mcpClientConfigJson = useMemo(() => {
    return JSON.stringify(
      {
        mcpServers: {
          aurageo: {
            type: "http",
            url: `${origin}/api/mcp/${workspace.id}`,
            headers: {
              Authorization: `Bearer ${workspace.mcpApiKey}`,
              "X-AuraGEO-Tenant": workspace.id,
              "X-AuraGEO-Brand": workspace.brandDomain,
            },
          },
        },
      },
      null,
      2
    );
  }, [origin, workspace.id, workspace.mcpApiKey, workspace.brandDomain]);

  const handleCopy = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopiedId(id);
    onNotifyAction(label);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleRunMcpTest = async () => {
    const preset =
      MCP_TEST_PRESETS.find((p) => p.id === selectedPresetId) ??
      MCP_TEST_PRESETS[0];

    setMcpLoading(true);
    setMcpError(null);
    try {
      const res = await fetch(`/api/mcp/${encodeURIComponent(workspace.id)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${workspace.mcpApiKey}`,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: preset.method,
          params: preset.params,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error?.message || `Erro ao consultar /api/mcp/${workspace.id}`
        );
      }
      setMcpResponse(JSON.stringify(data, null, 2));
    } catch (err) {
      setMcpError(
        err instanceof Error ? err.message : "Falha ao executar chamada MCP."
      );
    } finally {
      setMcpLoading(false);
    }
  };

  const endpoints = [
    {
      id: "mcp_url",
      label: "Servidor MCP Isolado (JSON-RPC 2.0 + Bearer)",
      url: `${origin}/api/mcp/${workspace.id}`,
      note: "Exige Authorization: Bearer <mcpApiKey> desta conta e isola ferramentas list_campaigns, get_campaign_attribution, get_account_summary, get_geo_assets e verify_domain_geo",
    },
    {
      id: "webmcp_url",
      label: "Manifesto WebMCP da Conta",
      url: `${origin}/api/mcp/${workspace.id}/webmcp.json`,
      note: "Descoberta automática isolada por cliente para navegadores e agentes compatíveis com WebMCP 1.0",
    },
    {
      id: "llms_url",
      label: "Índice llms.txt da Conta",
      url: `${origin}/api/mcp/${workspace.id}/llms.txt`,
      note: "Resumo canônico da marca e endpoints MCP exclusivos para crawlers e modelos de linguagem",
    },
    {
      id: "skills_url",
      label: "Catálogo de Skills (API)",
      url: `${origin}/api/skills`,
      note: "Retorna todas as Skills estruturadas em JSON ou ?format=md no endpoint individual",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Cabeçalho e Credencial MCP da Conta */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
              Conexão MCP, WebMCP & Skills para IAs do Cliente
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Endpoints padronizados e Skills em Markdown para orientar ChatGPT, Claude, Cursor e Gemini ao consultar a conta{" "}
              <strong className="text-[#FAFAFA]">{workspace.brandName}</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#27272A] bg-[#09090B] px-3">
              <KeyRound className="h-3.5 w-3.5 text-[#06B6D4]" strokeWidth={1.5} />
              <span className="font-mono text-xs text-[#FAFAFA]">
                {workspace.mcpApiKey}
              </span>
              <button
                type="button"
                onClick={() =>
                  handleCopy("api_key", workspace.mcpApiKey, "Chave MCP copiada")
                }
                aria-label="Copiar chave MCP da conta"
                className="text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer ml-1"
              >
                {copiedId === "api_key" ? (
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={onRegenerateApiKey}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#18181B] px-3 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-[#3F3F46] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Rotacionar chave</span>
            </button>
          </div>
        </div>

        {/* Grade de Endpoints Reais */}
        <div className="grid grid-cols-1 divide-y md:divide-y-0 md:divide-x divide-[#27272A] md:grid-cols-2">
          <div className="divide-y divide-[#27272A]">
            {endpoints.map((ep) => (
              <div key={ep.id} className="px-5 py-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    {ep.label}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(ep.id, ep.url, `${ep.label} copiado`)
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#06B6D4] hover:text-[#22D3EE] cursor-pointer"
                  >
                    {copiedId === ep.id ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copiar URL</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="font-mono text-[11px] text-[#E4E4E7] break-all">
                  {ep.url}
                </div>
                <p className="text-[11px] text-[#71717A]">{ep.note}</p>
              </div>
            ))}
          </div>

          <div className="p-5 flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-xs font-semibold text-[#FAFAFA]">
                Configuração pronta para cliente MCP
              </h3>
              <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                Cole este bloco em Claude Desktop, Cursor ou no conector MCP do seu agente.
              </p>
            </div>
            <CodeTerminal
              filename="mcp.json"
              languageLabel="JSON · MCP Client Config"
              code={mcpClientConfigJson}
              mimeType="application/json;charset=utf-8"
              maxHeightClass="max-h-[260px]"
              onCopy={onNotifyAction}
              onDownload={onNotifyAction}
            />
          </div>
        </div>
      </section>

      {/* Skills Oficiais para IAs do Cliente */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-[#27272A] px-5 py-4">
          <div className="flex items-start gap-2.5">
            <BookOpen
              className="h-4 w-4 text-[#818CF8] mt-0.5 shrink-0"
              strokeWidth={1.5}
            />
            <div>
              <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
                Skills Oficiais para Orientar as IAs do Cliente
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Instruções em Markdown (SKILL.md) que ensinam agentes conectados via MCP a consultar campanhas, validar guardrails e publicar GEO sem alucinações.
              </p>
            </div>
          </div>

          <div
            className="inline-flex flex-wrap rounded-lg border border-[#27272A] bg-[#09090B] p-0.5 w-fit"
            role="tablist"
            aria-label="Selecionar Skill AuraGEO"
          >
            {AURAGEO_SKILLS.map((skill) => {
              const active = skill.slug === selectedSkill.slug;
              return (
                <button
                  key={skill.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSkillSlug(skill.slug)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#18181B] text-[#FAFAFA]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {skill.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <div className="text-xs text-[#06B6D4] font-medium">
                {selectedSkill.audience}
              </div>
              <h3 className="text-sm font-semibold text-[#FAFAFA] mt-1">
                {selectedSkill.title}
              </h3>
              <p className="text-xs text-[#D4D4D8] leading-relaxed mt-1.5">
                {selectedSkill.summary}
              </p>
            </div>

            <div className="border-t border-[#27272A] pt-3.5">
              <div className="text-[11px] font-medium text-[#A1A1AA] mb-2">
                Quando a IA deve ativar esta Skill
              </div>
              <ul className="space-y-1.5 text-xs text-[#D4D4D8]">
                {selectedSkill.triggers.map((trigger, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-[11px] text-[#818CF8] tabular-nums mt-0.5">
                      {i + 1}.
                    </span>
                    <span>{trigger}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#27272A] pt-3.5 space-y-1.5">
              <div className="text-[11px] font-medium text-[#A1A1AA]">
                Tools MCP utilizadas
              </div>
              <div className="font-mono text-xs text-[#10B981]">
                {selectedSkill.mcpTools.join(" · ")}
              </div>
              <div className="pt-1 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-[#71717A] truncate">
                  {origin}/api/skills/{selectedSkill.slug}?format=md
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `skill_url_${selectedSkill.slug}`,
                      `${origin}/api/skills/${selectedSkill.slug}?format=md`,
                      "URL direta da Skill copiada"
                    )
                  }
                  className="text-[#06B6D4] hover:text-[#22D3EE] font-medium shrink-0 cursor-pointer"
                >
                  {copiedId === `skill_url_${selectedSkill.slug}`
                    ? "Copiado"
                    : "Copiar URL"}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <CodeTerminal
              filename={`${selectedSkill.slug}.SKILL.md`}
              languageLabel="Markdown · Agent Skill"
              code={selectedSkill.markdown}
              mimeType="text/markdown;charset=utf-8"
              maxHeightClass="max-h-[360px]"
              onCopy={onNotifyAction}
              onDownload={onNotifyAction}
            />
          </div>
        </div>
      </section>

      {/* Console de Teste JSON-RPC 2.0 ao Vivo */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] pb-4">
          <div className="flex items-start gap-2.5">
            <Terminal
              className="h-4 w-4 text-[#06B6D4] mt-0.5 shrink-0"
              strokeWidth={1.5}
            />
            <div>
              <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
                Testador MCP ao Vivo (JSON-RPC 2.0)
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Dispare uma chamada autenticada para{" "}
                <span className="font-mono text-[#FAFAFA]">
                  POST /api/mcp/{workspace.id}
                </span>{" "}
                e valide o retorno exato que o agente externo receberá.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label htmlFor="mcp-preset-select" className="sr-only">
              Método MCP para testar
            </label>
            <select
              id="mcp-preset-select"
              value={selectedPresetId}
              onChange={(e) => setSelectedPresetId(e.target.value)}
              className="h-9 rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
            >
              {MCP_TEST_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleRunMcpTest}
              disabled={mcpLoading}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {mcpLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Executando...</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Executar Chamada MCP</span>
                </>
              )}
            </button>
          </div>
        </div>

        {mcpError && (
          <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
            <span>{mcpError}</span>
          </div>
        )}

        {mcpResponse ? (
          <CodeTerminal
            filename="mcp-response.json"
            languageLabel="JSON-RPC 2.0 · Resposta do Servidor"
            code={mcpResponse}
            mimeType="application/json;charset=utf-8"
            maxHeightClass="max-h-[320px]"
            onCopy={onNotifyAction}
            onDownload={onNotifyAction}
          />
        ) : (
          <p className="text-xs text-[#71717A]">
            Selecione um método acima e clique em <strong className="text-[#D4D4D8]">Executar Chamada MCP</strong> para inspecionar a resposta JSON-RPC ao vivo.
          </p>
        )}
      </section>
    </div>
  );
}
