import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import type {
  ClientAccountStatus,
  ClientPlan,
  ClientTenant,
  WorkspaceProfile,
} from "../types";
import { DesignSystemView } from "./DesignSystemView";

interface AdminViewProps {
  tenants: ClientTenant[];
  activeTenantId: string;
  activeWorkspace: WorkspaceProfile;
  onSelectTenantAndOpen: (tenantId: string) => void;
  onCreateTenant: (input: {
    brandName: string;
    brandDomain: string;
    sector: string;
    plan: ClientPlan;
    competitors: string[];
  }) => void;
  onUpdateTenantProfile: (
    tenantId: string,
    patch: Partial<WorkspaceProfile>
  ) => void;
  onNotifyAction: (message: string) => void;
}

type AdminTab = "clients" | "audit" | "design-system";

type AuditCheckStatus = "pass" | "warn" | "fail";

interface LiveAuditCheck {
  id: string;
  category: "AI & MCP" | "UX/UI & WCAG AA";
  title: string;
  target: string;
  status: AuditCheckStatus;
  detail: string;
  recommendation?: string;
}

const PLAN_OPTIONS: ClientPlan[] = ["Starter", "Growth", "Enterprise"];
const STATUS_OPTIONS: ClientAccountStatus[] = ["Ativa", "Onboarding", "Pausada"];

export function AdminView({
  tenants,
  activeTenantId,
  activeWorkspace,
  onSelectTenantAndOpen,
  onCreateTenant,
  onUpdateTenantProfile,
  onNotifyAction,
}: AdminViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("clients");
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Novo cliente form state
  const [newBrand, setNewBrand] = useState("");
  const [newDomain, setNewDomain] = useState("");
  const [newSector, setNewSector] = useState("");
  const [newPlan, setNewPlan] = useState<ClientPlan>("Growth");
  const [newCompetitors, setNewCompetitors] = useState("");

  // Auditoria real DOM + Endpoints MCP/WebMCP
  const [auditRunning, setAuditRunning] = useState(false);
  const [auditChecks, setAuditChecks] = useState<LiveAuditCheck[]>([]);
  const [lastAuditAt, setLastAuditAt] = useState<string | null>(null);

  const fleetStats = useMemo(() => {
    const activeAccounts = tenants.filter(
      (t) => t.profile.accountStatus === "Ativa"
    ).length;
    const totalCampaigns = tenants.reduce(
      (acc, t) =>
        acc + t.campaigns.filter((c) => c.status === "Ativa").length,
      0
    );
    const totalRevenue = tenants.reduce(
      (acc, t) =>
        acc + t.campaigns.reduce((sum, c) => sum + c.attributedRevenue, 0),
      0
    );
    const totalAudits = tenants.reduce(
      (acc, t) => acc + t.profile.auditsUsed,
      0
    );
    return {
      totalAccounts: tenants.length,
      activeAccounts,
      totalCampaigns,
      totalRevenue,
      totalAudits,
    };
  }, [tenants]);

  const runLiveAudit = useCallback(async () => {
    setAuditRunning(true);
    const results: LiveAuditCheck[] = [];

    // 1. Endpoint /api/health
    try {
      const res = await fetch("/api/health");
      const data = await res.json();
      results.push({
        id: "api-health",
        category: "AI & MCP",
        title: "API Backend & Gemini Readiness",
        target: "GET /api/health",
        status: res.ok ? "pass" : "fail",
        detail: res.ok
          ? `HTTP ${res.status} · Servidor ativo (${
              data.geminiConfigured
                ? "Gemini API configurada"
                : "Gemini em fallback estruturado"
            }).`
          : `HTTP ${res.status} retornado pelo backend.`,
        recommendation: data.geminiConfigured
          ? undefined
          : "Defina GEMINI_API_KEY no servidor para respostas generativas ao vivo.",
      });
    } catch {
      results.push({
        id: "api-health",
        category: "AI & MCP",
        title: "API Backend & Gemini Readiness",
        target: "GET /api/health",
        status: "fail",
        detail: "Não foi possível alcançar /api/health.",
        recommendation: "Verifique se o servidor Express/Vite está ativo.",
      });
    }

    // 2. /api/mcp/:tenantId/llms.txt
    const tenantLlmsPath = `/api/mcp/${encodeURIComponent(activeWorkspace.id)}/llms.txt`;
    try {
      const res = await fetch(tenantLlmsPath);
      const text = await res.text();
      const valid = res.ok && text.includes("#") && text.length > 40;
      results.push({
        id: "llms-txt",
        category: "AI & MCP",
        title: "Índice llms.txt isolado da conta",
        target: `GET ${tenantLlmsPath}`,
        status: valid ? "pass" : "fail",
        detail: valid
          ? `HTTP ${res.status} · ${text.length} caracteres legíveis para crawlers de LLM.`
          : `HTTP ${res.status} · Conteúdo ausente ou incompleto.`,
      });
    } catch {
      results.push({
        id: "llms-txt",
        category: "AI & MCP",
        title: "Índice llms.txt isolado da conta",
        target: `GET ${tenantLlmsPath}`,
        status: "fail",
        detail: `Falha ao buscar ${tenantLlmsPath}.`,
      });
    }

    // 3. /api/mcp/:tenantId/webmcp.json
    const tenantManifestPath = `/api/mcp/${encodeURIComponent(activeWorkspace.id)}/webmcp.json`;
    try {
      const res = await fetch(tenantManifestPath);
      const json = await res.json();
      const toolsLen = Array.isArray(json?.tools) ? json.tools.length : 0;
      const valid = res.ok && Boolean(json?.service?.mcp_endpoint) && toolsLen > 0;
      results.push({
        id: "webmcp-manifest",
        category: "AI & MCP",
        title: "Manifesto de descoberta WebMCP da conta",
        target: `GET ${tenantManifestPath}`,
        status: valid ? "pass" : "warn",
        detail: valid
          ? `HTTP ${res.status} · JSON válido com ${toolsLen} ferramentas declaradas para ${activeWorkspace.brandName}.`
          : `HTTP ${res.status} · Manifesto sem ferramentas declaradas.`,
      });
    } catch {
      results.push({
        id: "webmcp-manifest",
        category: "AI & MCP",
        title: "Manifesto de descoberta WebMCP da conta",
        target: `GET ${tenantManifestPath}`,
        status: "fail",
        detail: "Manifesto JSON inválido ou inacessível.",
      });
    }

    // 4. /api/skills
    try {
      const res = await fetch("/api/skills");
      const data = await res.json();
      const count = Array.isArray(data?.skills) ? data.skills.length : 0;
      results.push({
        id: "skills-catalog",
        category: "AI & MCP",
        title: "Catálogo de Skills (SKILL.md) para agentes",
        target: "GET /api/skills",
        status: res.ok && count > 0 ? "pass" : "fail",
        detail:
          res.ok && count > 0
            ? `HTTP ${res.status} · ${count} Skills publicadas para instruir agentes clientes.`
            : "Nenhuma Skill encontrada no endpoint.",
      });
    } catch {
      results.push({
        id: "skills-catalog",
        category: "AI & MCP",
        title: "Catálogo de Skills (SKILL.md) para agentes",
        target: "GET /api/skills",
        status: "fail",
        detail: "Falha ao consultar /api/skills.",
      });
    }

    // 5. POST /api/mcp/:tenantId JSON-RPC 2.0 (isolamento 401 + Bearer 200 tools/list)
    const tenantMcpPath = `/api/mcp/${encodeURIComponent(activeWorkspace.id)}`;
    try {
      const unauthRes = await fetch(tenantMcpPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "admin-audit-unauth",
          method: "tools/list",
          params: {},
        }),
      });
      const authRes = await fetch(tenantMcpPath, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeWorkspace.mcpApiKey}`,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "admin-audit-auth",
          method: "tools/list",
          params: {},
        }),
      });
      const rpc = await authRes.json();
      const toolsCount = Array.isArray(rpc?.result?.tools)
        ? rpc.result.tools.length
        : 0;
      const isolatedOk = unauthRes.status === 401;
      const authOk = authRes.ok && toolsCount >= 4;
      results.push({
        id: "mcp-jsonrpc",
        category: "AI & MCP",
        title: "Isolamento & Autenticação Bearer no Servidor MCP",
        target: `POST ${tenantMcpPath}`,
        status: isolatedOk && authOk ? "pass" : authOk ? "warn" : "fail",
        detail: `Sem token: HTTP ${unauthRes.status} (esperado 401) · Com Bearer da conta: HTTP ${authRes.status} (${toolsCount} tools MCP).`,
        recommendation:
          isolatedOk && authOk
            ? undefined
            : "Verifique a sincronização da chave mcpApiKey da conta ativa.",
      });
    } catch {
      results.push({
        id: "mcp-jsonrpc",
        category: "AI & MCP",
        title: "Isolamento & Autenticação Bearer no Servidor MCP",
        target: `POST ${tenantMcpPath}`,
        status: "fail",
        detail: `Falha de conexão com POST ${tenantMcpPath}.`,
      });
    }

    // 6. Head WebMCP & Schema.org JSON-LD no documento
    const webMcpMetaCount = document.querySelectorAll(
      'meta[name^="webmcp:"]'
    ).length;
    const jsonLdCount = document.querySelectorAll(
      'script[type="application/ld+json"]'
    ).length;
    results.push({
      id: "dom-head-discovery",
      category: "AI & MCP",
      title: "Metatags WebMCP & JSON-LD no <head>",
      target: "document.head",
      status: webMcpMetaCount >= 2 && jsonLdCount >= 1 ? "pass" : "warn",
      detail: `${webMcpMetaCount} metatags webmcp:* e ${jsonLdCount} bloco Schema.org JSON-LD ativos.`,
      recommendation:
        webMcpMetaCount >= 2
          ? undefined
          : "Adicione metatags webmcp:manifest e JSON-LD no index.html.",
    });

    // 7. WCAG AA: Skip link + landmarks semânticos
    const hasSkip = Boolean(document.querySelector("[data-skip-link]"));
    const hasMain = Boolean(document.querySelector("main#main-content"));
    const hasNav = Boolean(document.querySelector("nav[aria-label]"));
    const hasHeader = Boolean(document.querySelector("header"));
    const landmarksOk = hasSkip && hasMain && hasNav && hasHeader;
    results.push({
      id: "wcag-landmarks",
      category: "UX/UI & WCAG AA",
      title: "Landmarks semânticos & Skip-to-Content",
      target: "DOM Layout",
      status: landmarksOk ? "pass" : "warn",
      detail: `Skip link: ${hasSkip ? "Sim" : "Não"} · <header>: ${
        hasHeader ? "Sim" : "Não"
      } · <nav>: ${hasNav ? "Sim" : "Não"} · <main>: ${
        hasMain ? "Sim" : "Não"
      }.`,
    });

    // 8. Cobertura de rótulos acessíveis em inputs visíveis
    const fields = Array.from(
      document.querySelectorAll("input, select, textarea")
    ).filter((el) => {
      const style = window.getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden";
    });
    const unlabeled = fields.filter((el) => {
      const id = el.getAttribute("id");
      const hasLabelFor = id
        ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`))
        : false;
      const hasAria =
        Boolean(el.getAttribute("aria-label")) ||
        Boolean(el.getAttribute("aria-labelledby"));
      return !hasLabelFor && !hasAria;
    });
    results.push({
      id: "wcag-labels",
      category: "UX/UI & WCAG AA",
      title: "Associação de <label> / aria-label em campos",
      target: `${fields.length} campos renderizados`,
      status: unlabeled.length === 0 ? "pass" : "warn",
      detail:
        unlabeled.length === 0
          ? "Todos os campos visíveis possuem vínculo programático de rótulo."
          : `${unlabeled.length} campo(s) sem vínculo htmlFor/aria-label nesta tela.`,
      recommendation:
        unlabeled.length === 0
          ? undefined
          : "Vincule todos os inputs via htmlFor/id ou aria-label.",
    });

    // 9. Disciplina Precision Dark (tabular-nums & zero pulsing AI dots)
    const tabularCount = document.querySelectorAll(".tabular-nums").length;
    const pulseCount = document.querySelectorAll(".animate-pulse").length;
    results.push({
      id: "ux-precision-dark",
      category: "UX/UI & WCAG AA",
      title: "Disciplina Visual Precision Dark & Telemetria",
      target: "Tipografia & Estados",
      status: tabularCount > 0 && pulseCount === 0 ? "pass" : "warn",
      detail: `${tabularCount} elementos com tabular-nums · ${pulseCount} animações pulse ativas.`,
      recommendation:
        pulseCount === 0
          ? undefined
          : "Evite pontos ou cards pulsantes fora de estados de carregamento.",
    });

    setAuditChecks(results);
    setLastAuditAt(new Date().toLocaleTimeString("pt-BR"));
    setAuditRunning(false);
  }, [activeWorkspace.id, activeWorkspace.brandName, activeWorkspace.mcpApiKey]);

  useEffect(() => {
    if (activeTab === "audit" && auditChecks.length === 0) {
      runLiveAudit();
    }
  }, [activeTab, auditChecks.length, runLiveAudit]);

  const auditCounts = useMemo(() => {
    return {
      pass: auditChecks.filter((c) => c.status === "pass").length,
      warn: auditChecks.filter((c) => c.status === "warn").length,
      fail: auditChecks.filter((c) => c.status === "fail").length,
    };
  }, [auditChecks]);

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanDomain = newDomain
      .trim()
      .replace(/^https?:\/\//i, "")
      .replace(/\/+$/, "");
    if (!newBrand.trim() || !cleanDomain) return;

    onCreateTenant({
      brandName: newBrand.trim(),
      brandDomain: cleanDomain,
      sector: newSector.trim() || "SaaS B2B",
      plan: newPlan,
      competitors: newCompetitors
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
    });

    setNewBrand("");
    setNewDomain("");
    setNewSector("");
    setNewCompetitors("");
    setShowCreateForm(false);
    onNotifyAction(`Conta "${newBrand.trim()}" criada no Admin AuraGEO`);
  };

  const formatBRL = (val: number) =>
    val.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    });

  return (
    <div className="space-y-6">
      {/* Navegação Interna do Painel Admin */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-semibold text-[#06B6D4]">
                CONSOLE INTERNO AURAGEO
              </span>
              <span className="text-[#52525B]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-[#A1A1AA]">
                Invisível no painel do cliente
              </span>
            </div>
            <h2 className="mt-1 text-base font-semibold text-[#FAFAFA] tracking-tight">
              Administração de Contas, Auditoria UX/IA e Design System
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Seções do painel administrativo"
            className="inline-flex flex-wrap rounded-lg border border-[#27272A] bg-[#09090B] p-0.5 w-fit"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "clients"}
              onClick={() => setActiveTab("clients")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "clients"
                  ? "bg-[#18181B] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              <Building2 className="h-3.5 w-3.5 text-[#818CF8]" />
              <span>Clientes & Contas</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "audit"}
              onClick={() => setActiveTab("audit")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "audit"
                  ? "bg-[#18181B] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Auditoria UX/UI & IAs</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "design-system"}
              onClick={() => setActiveTab("design-system")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "design-system"
                  ? "bg-[#18181B] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              <Palette className="h-3.5 w-3.5 text-[#06B6D4]" />
              <span>Design System (Interno)</span>
            </button>
          </div>
        </div>
      </section>

      {/* ABA 1: CLIENTES & CONTAS */}
      {activeTab === "clients" && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#27272A] bg-[#121215] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#27272A] overflow-hidden">
            <div className="p-4">
              <div className="text-[11px] text-[#A1A1AA]">
                Contas cadastradas
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#FAFAFA] tabular-nums">
                {fleetStats.totalAccounts}
              </div>
              <div className="mt-0.5 text-[11px] text-[#10B981] font-mono tabular-nums">
                {fleetStats.activeAccounts} ativas em produção
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] text-[#A1A1AA]">
                Campanhas MCP ativas
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#FAFAFA] tabular-nums">
                {fleetStats.totalCampaigns}
              </div>
              <div className="mt-0.5 text-[11px] text-[#71717A]">
                Distribuição multi-tenant
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] text-[#A1A1AA]">
                Receita atribuída (frota)
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#10B981] tabular-nums">
                {formatBRL(fleetStats.totalRevenue)}
              </div>
              <div className="mt-0.5 text-[11px] text-[#71717A]">
                Consolidado via UTM & Cupons
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] text-[#A1A1AA]">
                Auditorias executadas
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#06B6D4] tabular-nums">
                {fleetStats.totalAudits}
              </div>
              <div className="mt-0.5 text-[11px] text-[#71717A]">
                Simulações no ciclo atual
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-[#FAFAFA]">
                  Carteira de Clientes AuraGEO Ads
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Gerencie planos, status operacional ou entre no painel de qualquer cliente para auditar campanhas e GEO.
                </p>
              </div>
              <button
                type="button"
                aria-expanded={showCreateForm}
                onClick={() => setShowCreateForm((v) => !v)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {showCreateForm ? (
                  <>
                    <X className="h-3.5 w-3.5" />
                    <span>Cancelar</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    <span>Novo Cliente</span>
                  </>
                )}
              </button>
            </div>

            {showCreateForm && (
              <form
                onSubmit={handleCreateSubmit}
                className="border-b border-[#27272A] bg-[#09090B]/60 p-5 space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label
                      htmlFor="admin-new-brand"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Nome da empresa
                    </label>
                    <input
                      id="admin-new-brand"
                      type="text"
                      required
                      value={newBrand}
                      onChange={(e) => setNewBrand(e.target.value)}
                      placeholder="Ex: ClinicaHub SaaS"
                      className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-new-domain"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Domínio principal
                    </label>
                    <input
                      id="admin-new-domain"
                      type="text"
                      required
                      value={newDomain}
                      onChange={(e) => setNewDomain(e.target.value)}
                      placeholder="clinicahub.com.br"
                      className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 font-mono text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-new-plan"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Plano contratado
                    </label>
                    <select
                      id="admin-new-plan"
                      value={newPlan}
                      onChange={(e) =>
                        setNewPlan(e.target.value as ClientPlan)
                      }
                      className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                    >
                      {PLAN_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="admin-new-sector"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Setor / Vertical
                    </label>
                    <input
                      id="admin-new-sector"
                      type="text"
                      value={newSector}
                      onChange={(e) => setNewSector(e.target.value)}
                      placeholder="Ex: SaaS B2B / Fintech"
                      className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-new-competitors"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Concorrentes iniciais (vírgula)
                    </label>
                    <input
                      id="admin-new-competitors"
                      type="text"
                      value={newCompetitors}
                      onChange={(e) => setNewCompetitors(e.target.value)}
                      placeholder="Concorrente A, Concorrente B"
                      className="h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-sm text-[#FAFAFA] focus:outline-none focus:border-[#6366F1]"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer"
                  >
                    Criar Conta de Cliente
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#27272A] bg-[#09090B]/60 text-[11px] font-medium text-[#A1A1AA]">
                    <th className="py-3 pl-5 pr-3">Cliente & Domínio</th>
                    <th className="py-3 px-3">Plano</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Campanhas</th>
                    <th className="py-3 px-3 text-right">Auditorias</th>
                    <th className="py-3 px-3 text-right">Receita / ROAS</th>
                    <th className="py-3 pl-3 pr-5 text-right">Painel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A] text-xs">
                  {tenants.map((tenant) => {
                    const p = tenant.profile;
                    const isCurrent = p.id === activeTenantId;
                    const activeCampaigns = tenant.campaigns.filter(
                      (c) => c.status === "Ativa"
                    ).length;
                    const revenue = tenant.campaigns.reduce(
                      (acc, c) => acc + c.attributedRevenue,
                      0
                    );
                    const spend = tenant.campaigns.reduce(
                      (acc, c) => acc + c.spend,
                      0
                    );
                    const roas = spend > 0 ? revenue / spend : 0;

                    return (
                      <tr
                        key={p.id}
                        className={
                          isCurrent ? "bg-[#18181B]" : "hover:bg-[#18181B]/70"
                        }
                      >
                        <td className="py-3.5 pl-5 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-[#FAFAFA]">
                              {p.brandName}
                            </span>
                            {isCurrent && (
                              <span className="font-mono text-[10px] text-[#06B6D4]">
                                Em exibição
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-[#71717A] mt-0.5">
                            {p.brandDomain} · {p.sector}
                          </div>
                        </td>

                        <td className="py-3.5 px-3">
                          <select
                            aria-label={`Plano de ${p.brandName}`}
                            value={p.plan}
                            onChange={(e) => {
                              onUpdateTenantProfile(p.id, {
                                plan: e.target.value as ClientPlan,
                              });
                              onNotifyAction(
                                `Plano de ${p.brandName} atualizado para ${e.target.value}`
                              );
                            }}
                            className="h-8 rounded-md border border-[#27272A] bg-[#09090B] px-2 text-xs text-[#FAFAFA] focus:outline-none focus:border-[#6366F1] cursor-pointer"
                          >
                            {PLAN_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3.5 px-3">
                          <select
                            aria-label={`Status de ${p.brandName}`}
                            value={p.accountStatus}
                            onChange={(e) => {
                              onUpdateTenantProfile(p.id, {
                                accountStatus: e.target
                                  .value as ClientAccountStatus,
                              });
                              onNotifyAction(
                                `Status de ${p.brandName} alterado para ${e.target.value}`
                              );
                            }}
                            className={`h-8 rounded-md border border-[#27272A] bg-[#09090B] px-2 text-xs focus:outline-none focus:border-[#6366F1] cursor-pointer ${
                              p.accountStatus === "Ativa"
                                ? "text-[#10B981]"
                                : p.accountStatus === "Onboarding"
                                ? "text-[#06B6D4]"
                                : "text-[#A1A1AA]"
                            }`}
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option
                                key={opt}
                                value={opt}
                                className="bg-[#09090B] text-[#FAFAFA]"
                              >
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#E4E4E7]">
                          {activeCampaigns}/{tenant.campaigns.length}
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#A1A1AA]">
                          {p.auditsUsed}/{p.monthlyAuditLimit}
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="font-semibold text-[#FAFAFA]">
                            {formatBRL(revenue)}
                          </div>
                          <div className="text-[11px] text-[#10B981]">
                            {roas.toFixed(1).replace(".", ",")}x ROAS
                          </div>
                        </td>

                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectTenantAndOpen(p.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#27272A] bg-[#09090B] px-3 text-xs font-medium text-[#FAFAFA] hover:border-[#6366F1] transition-colors cursor-pointer"
                          >
                            <span>Abrir Painel</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-[#818CF8]" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ABA 2: AUDITORIA REAL DE UX/UI, ACESSIBILIDADE & PROTOCOLOS DE IA */}
      {activeTab === "audit" && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] pb-4">
              <div>
                <h3 className="text-sm font-semibold text-[#FAFAFA]">
                  Auditoria Automatizada: Legibilidade para Humanos (WCAG AA) e IAs (MCP/WebMCP)
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Executa verificações reais no DOM renderizado e testa ao vivo os endpoints públicos usados por agentes de IA.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {lastAuditAt && (
                  <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                    Executado às {lastAuditAt}
                  </span>
                )}
                <button
                  type="button"
                  onClick={runLiveAudit}
                  disabled={auditRunning}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {auditRunning ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Auditando...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Reexecutar Auditoria</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#27272A] rounded-lg border border-[#27272A] bg-[#09090B]">
              <div className="p-3.5">
                <div className="text-[11px] text-[#A1A1AA]">Aprovados</div>
                <div className="mt-0.5 font-mono text-xl font-semibold text-[#10B981] tabular-nums">
                  {auditCounts.pass}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] text-[#A1A1AA]">Pontos de atenção</div>
                <div className="mt-0.5 font-mono text-xl font-semibold text-amber-400 tabular-nums">
                  {auditCounts.warn}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] text-[#A1A1AA]">Falhas críticas</div>
                <div className="mt-0.5 font-mono text-xl font-semibold text-red-400 tabular-nums">
                  {auditCounts.fail}
                </div>
              </div>
            </div>

            <div className="divide-y divide-[#27272A] border-t border-[#27272A]">
              {auditChecks.map((check) => (
                <div
                  key={check.id}
                  className="py-3.5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {check.status === "pass" ? (
                        <CheckCircle2
                          className="h-4 w-4 text-[#10B981] shrink-0"
                          strokeWidth={1.75}
                        />
                      ) : check.status === "warn" ? (
                        <AlertTriangle
                          className="h-4 w-4 text-amber-400 shrink-0"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <XCircle
                          className="h-4 w-4 text-red-400 shrink-0"
                          strokeWidth={1.75}
                        />
                      )}
                      <span className="text-xs font-semibold text-[#FAFAFA]">
                        {check.title}
                      </span>
                      <span className="font-mono text-[11px] text-[#71717A]">
                        · {check.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#D4D4D8] pl-6">{check.detail}</p>
                    {check.recommendation && (
                      <p className="text-[11px] text-[#06B6D4] pl-6">
                        Ação recomendada: {check.recommendation}
                      </p>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-[#A1A1AA] pl-6 sm:pl-0 shrink-0">
                    {check.target}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ABA 3: DESIGN SYSTEM INTERNO */}
      {activeTab === "design-system" && (
        <DesignSystemView onNotifyAction={onNotifyAction} />
      )}
    </div>
  );
}
