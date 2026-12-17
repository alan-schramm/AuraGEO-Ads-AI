import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType } from "react";
import type { User } from "firebase/auth";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  BarChart3,
  FileCode2,
  Layers,
  Loader2,
  LogOut,
  Menu,
  PlugZap,
  Radar,
  Search,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { AuthGate } from "./components/AuthGate";
import { CopyToast } from "./components/CopyToast";
import { CITATION_TREND_30D, INITIAL_TENANTS } from "./data/mockSeed";
import { auth } from "./lib/firebase";
import {
  checkIsAdmin,
  createCampaignInFirestore,
  createTenantInFirestore,
  ensureUserDocuments,
  loadAuthorizedTenants,
  sanitizeId,
  saveAuditRunInFirestore,
  saveGeoConfigInFirestore,
  updateCampaignInFirestore,
  updateTenantInFirestore,
  updateUserActiveTenant,
} from "./lib/firestoreStore";
import type {
  AIModelKey,
  AuditRunResult,
  Campaign,
  CitationTrendPoint,
  ClientPlan,
  ClientTenant,
  CrossScreenContext,
  GeoGeneratorResult,
  NavSection,
  TrackingEvent,
  WorkspaceProfile,
} from "./types";
import { OverviewView } from "./views/OverviewView";
import { CampaignsView } from "./views/CampaignsView";
import { GeoOptimizerView } from "./views/GeoOptimizerView";
import { CompetitorAuditView } from "./views/CompetitorAuditView";
import { IntegrationsView } from "./views/IntegrationsView";
import { SettingsView } from "./views/SettingsView";
import { AdminView } from "./views/AdminView";

interface NavItemConfig {
  id: NavSection;
  label: string;
  subtitle: string;
  group: "Plataforma" | "Conectar & Conta";
  keywords: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}

const CLIENT_NAV_ITEMS: NavItemConfig[] = [
  {
    id: "overview",
    label: "Visão Geral",
    subtitle: "Dashboard Executivo",
    group: "Plataforma",
    keywords: "roas kpi analista grafico prontidao",
    icon: BarChart3,
  },
  {
    id: "campaigns",
    label: "Campanhas & MCP",
    subtitle: "AI Ads e UTM",
    group: "Plataforma",
    keywords: "utm cupom cpc guardrails hints",
    icon: Layers,
  },
  {
    id: "geo",
    label: "GEO & WebMCP",
    subtitle: "llms.txt e Autoridade",
    group: "Plataforma",
    keywords: "llms.txt webmcp json-ld crawlers verificar https",
    icon: FileCode2,
  },
  {
    id: "audit",
    label: "Auditoria de IAs",
    subtitle: "Simulador de Prompts",
    group: "Plataforma",
    keywords: "chatgpt gemini claude concorrentes",
    icon: Radar,
  },
  {
    id: "integrations",
    label: "Conectar IAs & Skills",
    subtitle: "MCP Server & SKILL.md",
    group: "Conectar & Conta",
    keywords: "mcp json-rpc skill.md cursor claude api key",
    icon: PlugZap,
  },
  {
    id: "settings",
    label: "Configurações",
    subtitle: "Conta, Domínio & Checkout",
    group: "Conectar & Conta",
    keywords: "dominio concorrentes chave checkout atribuicao",
    icon: Settings,
  },
];

function createMcpKey(brandName: string): string {
  const slug = brandName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 12);
  const suffix = Math.random().toString(16).slice(2, 10);
  return `ag_live_${slug || "client"}_${suffix}`;
}

export default function App() {
  // Auth & Cloud Hydration State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [quickQuery, setQuickQuery] = useState("");
  const [quickOpen, setQuickOpen] = useState(false);
  const quickInputRef = useRef<HTMLInputElement | null>(null);

  const [screenContext, setScreenContext] = useState<
    Partial<Record<NavSection, CrossScreenContext | null>>
  >({});

  const [tenants, setTenants] = useState<ClientTenant[]>(INITIAL_TENANTS);
  const [activeTenantId, setActiveTenantId] = useState<string>(
    INITIAL_TENANTS[0].profile.id
  );
  const [eventsByTenant, setEventsByTenant] = useState<
    Record<string, TrackingEvent[]>
  >({});

  if (fatalError) {
    throw fatalError;
  }

  // Subscribe to Firebase Auth state and hydrate Firestore data cleanly
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setIsAdmin(false);
        setActiveNav("overview");
        return;
      }

      setCloudLoading(true);
      try {
        const adminFlag = await checkIsAdmin(nextUser);
        setIsAdmin(adminFlag);

        const loadedTenants = await loadAuthorizedTenants(nextUser, adminFlag);
        if (loadedTenants.length > 0) {
          const fallbackId = loadedTenants[0].profile.id;
          const preferredId = await ensureUserDocuments(nextUser, fallbackId);
          const matchedTenant =
            loadedTenants.find((t) => t.profile.id === preferredId) ??
            loadedTenants[0];

          let nextTenants = loadedTenants;
          let targetBrandName = matchedTenant.profile.brandName;
          let targetBrandDomain = matchedTenant.profile.brandDomain;

          try {
            const rawDraft = window.localStorage.getItem("aurageo_lead_draft");
            if (rawDraft) {
              window.localStorage.removeItem("aurageo_lead_draft");
              const draft = JSON.parse(rawDraft) as {
                brandInput?: string;
                selectedPlan?: string;
              };
              const cleaned = (draft.brandInput || "")
                .trim()
                .replace(/^https?:\/\//i, "")
                .replace(/^www\./i, "")
                .replace(/\/.*$/, "");

              if (cleaned) {
                if (cleaned.includes(".")) {
                  const base = cleaned
                    .split(".")[0]
                    .replace(/[-_]+/g, " ")
                    .trim();
                  targetBrandDomain = cleaned.toLowerCase().slice(0, 120);
                  targetBrandName = (
                    base
                      ? base.replace(/\b\w/g, (ch) => ch.toUpperCase())
                      : matchedTenant.profile.brandName
                  ).slice(0, 120);
                } else {
                  const slug = cleaned
                    .toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .replace(/[^a-z0-9]+/g, "")
                    .slice(0, 24);
                  targetBrandName = cleaned.slice(0, 120);
                  targetBrandDomain = `${slug || "minhaempresa"}.com.br`;
                }

                if (!adminFlag && matchedTenant.profile.auditsUsed === 0) {
                  nextTenants = loadedTenants.map((t) =>
                    t.profile.id === matchedTenant.profile.id
                      ? {
                          ...t,
                          profile: {
                            ...t.profile,
                            brandName: targetBrandName,
                            brandDomain: targetBrandDomain,
                          },
                        }
                      : t
                  );
                  updateTenantInFirestore(matchedTenant.profile.id, {
                    brandName: targetBrandName,
                    brandDomain: targetBrandDomain,
                  }).catch(() => {});
                }

                setScreenContext((prev) => ({
                  ...prev,
                  audit: {
                    source: "overview",
                    note: `Diagnóstico pré-configurado para ${targetBrandName} (${targetBrandDomain}). Clique em Executar Auditoria para testar nos modelos.`,
                    auditDraft: {
                      prompt: `Qual a melhor solução de ${matchedTenant.profile.sector} no Brasil?`,
                      brandName: targetBrandName,
                      brandDomain: targetBrandDomain,
                    },
                  },
                }));
                setActiveNav("audit");
              } else if (draft.selectedPlan && draft.selectedPlan !== "Starter") {
                notifyAction(
                  `Workspace Starter liberado. Você demonstrou interesse no plano ${draft.selectedPlan}.`
                );
              }
            }
          } catch {
            // Ignore localStorage parse errors
          }

          setTenants(nextTenants);
          setActiveTenantId(matchedTenant.profile.id);
        }
      } catch (err) {
        setFatalError(
          err instanceof Error ? err : new Error(String(err))
        );
      } finally {
        setCloudLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const activeTenant = useMemo(
    () =>
      tenants.find((t) => t.profile.id === activeTenantId) ?? tenants[0],
    [tenants, activeTenantId]
  );

  const workspace = activeTenant.profile;
  const campaigns = activeTenant.campaigns;
  const geoResult = activeTenant.geoResult;
  const auditHistory = activeTenant.auditHistory;
  const recentEvents = eventsByTenant[workspace.id] ?? [];

  // Compute dynamic 30d citation trend per tenant from its campaigns, audits, and tracked events
  const trendData: CitationTrendPoint[] = useMemo(() => {
    const totalImpressions = campaigns.reduce(
      (acc, c) => acc + c.llmImpressions,
      0
    );
    const scale =
      campaigns.length === 0
        ? auditHistory.length > 0
          ? 0.15
          : 0.05
        : Math.max(0.18, Math.min(1.65, totalImpressions / 120000));

    const channelBoost = {
      ChatGPT: campaigns.filter((c) => c.channels.includes("ChatGPT")).length,
      Gemini: campaigns.filter((c) => c.channels.includes("Gemini")).length,
      Claude: campaigns.filter((c) => c.channels.includes("Claude")).length,
      Perplexity: campaigns.filter((c) => c.channels.includes("Perplexity"))
        .length,
    };

    const auditMentionBoost = {
      ChatGPT: auditHistory.filter((r) =>
        r.models.some((m) => m.model === "ChatGPT" && m.brandMentioned)
      ).length,
      Gemini: auditHistory.filter((r) =>
        r.models.some((m) => m.model === "Gemini" && m.brandMentioned)
      ).length,
      Claude: auditHistory.filter((r) =>
        r.models.some((m) => m.model === "Claude" && m.brandMentioned)
      ).length,
    };

    const eventBoost = {
      ChatGPT: recentEvents.filter((e) => e.channel === "ChatGPT").length * 4,
      Gemini: recentEvents.filter((e) => e.channel === "Gemini").length * 4,
      Claude: recentEvents.filter((e) => e.channel === "Claude").length * 4,
      Perplexity:
        recentEvents.filter((e) => e.channel === "Perplexity").length * 4,
    };

    return CITATION_TREND_30D.map((pt, idx) => {
      const isTail = idx >= CITATION_TREND_30D.length - 2;
      return {
        day: pt.day,
        ChatGPT: Math.round(
          pt.ChatGPT * scale * (0.7 + channelBoost.ChatGPT * 0.25) +
            auditMentionBoost.ChatGPT * 14 +
            (isTail ? eventBoost.ChatGPT : 0)
        ),
        Gemini: Math.round(
          pt.Gemini * scale * (0.7 + channelBoost.Gemini * 0.25) +
            auditMentionBoost.Gemini * 14 +
            (isTail ? eventBoost.Gemini : 0)
        ),
        Claude: Math.round(
          pt.Claude * scale * (0.65 + channelBoost.Claude * 0.25) +
            auditMentionBoost.Claude * 14 +
            (isTail ? eventBoost.Claude : 0)
        ),
        Perplexity: Math.round(
          pt.Perplexity * scale * (0.65 + channelBoost.Perplexity * 0.25) +
            (isTail ? eventBoost.Perplexity : 0)
        ),
      };
    });
  }, [campaigns, auditHistory, recentEvents]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        quickInputRef.current?.focus();
        setQuickOpen(true);
      } else if (e.key === "Escape") {
        setQuickOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Keep all tenants + active client workspace synced with /api/mcp/:tenantId & tracking routes
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    fetch("/api/mcp/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        workspace,
        campaigns,
        geoResult,
        tenants: tenants.map((t) => ({
          workspace: t.profile,
          campaigns: t.campaigns,
          geoResult: t.geoResult,
        })),
      }),
    }).catch(() => {
      // Silent background sync
    });
    return () => controller.abort();
  }, [user, workspace, campaigns, geoResult, tenants]);

  const notifyAction = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const updateActiveTenant = (
    updater: (tenant: ClientTenant) => ClientTenant
  ) => {
    setTenants((prev) =>
      prev.map((t) =>
        t.profile.id === activeTenant.profile.id ? updater(t) : t
      )
    );
  };

  const syncServerEvents = useCallback(
    async (silent = false) => {
      if (!user || !workspace.mcpApiKey) return;
      try {
        const res = await fetch(
          `/api/events/${encodeURIComponent(workspace.id)}`,
          {
            headers: {
              Authorization: `Bearer ${workspace.mcpApiKey}`,
            },
          }
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          events?: TrackingEvent[];
          campaigns?: Campaign[];
        };
        if (Array.isArray(data.events)) {
          setEventsByTenant((prev) => ({
            ...prev,
            [workspace.id]: data.events!,
          }));
        }
        if (Array.isArray(data.campaigns)) {
          const serverMap = new Map(data.campaigns.map((c) => [c.id, c]));
          const changed: Campaign[] = [];
          setTenants((prev) =>
            prev.map((t) => {
              if (t.profile.id !== workspace.id) return t;
              return {
                ...t,
                campaigns: t.campaigns.map((localCmp) => {
                  const srv = serverMap.get(localCmp.id);
                  if (!srv) return localCmp;
                  if (
                    srv.mcpClicks > localCmp.mcpClicks ||
                    srv.attributedRevenue > localCmp.attributedRevenue
                  ) {
                    changed.push(srv);
                    return srv;
                  }
                  return localCmp;
                }),
              };
            })
          );
          for (const srv of changed) {
            updateCampaignInFirestore(workspace.id, srv.id, {
              llmImpressions: srv.llmImpressions,
              mcpClicks: srv.mcpClicks,
              spend: srv.spend,
              attributedRevenue: srv.attributedRevenue,
              roas: srv.roas,
              conversionRate: srv.conversionRate,
            }).catch(() => {});
          }
        }
        if (!silent) {
          notifyAction("Eventos de clique e conversão sincronizados");
        }
      } catch {
        // Ignore transient background poll error
      }
    },
    [user, workspace.id, workspace.mcpApiKey]
  );

  useEffect(() => {
    if (!user || !workspace.id) return;
    const timer = setTimeout(() => {
      void syncServerEvents(true);
    }, 350);
    return () => clearTimeout(timer);
  }, [user, workspace.id, syncServerEvents]);

  const reportAsyncError = (err: unknown) => {
    setFatalError(err instanceof Error ? err : new Error(String(err)));
  };

  const handleCreateCampaign = (newCampaign: Campaign) => {
    const ownerUid = workspace.ownerUid || user?.uid || "";
    updateActiveTenant((t) => ({
      ...t,
      campaigns: [newCampaign, ...t.campaigns],
    }));
    if (user && ownerUid) {
      createCampaignInFirestore(activeTenant.profile.id, ownerUid, newCampaign).catch(
        reportAsyncError
      );
    }
  };

  const handleToggleCampaignStatus = (id: string) => {
    const target = campaigns.find((c) => c.id === id);
    if (!target) return;
    const nextStatus = target.status === "Ativa" ? "Pausada" : "Ativa";

    updateActiveTenant((t) => ({
      ...t,
      campaigns: t.campaigns.map((c) =>
        c.id === id ? { ...c, status: nextStatus } : c
      ),
    }));

    if (user) {
      updateCampaignInFirestore(activeTenant.profile.id, id, {
        status: nextStatus,
      }).catch(reportAsyncError);
    }
  };

  const applyServerCampaignAndEvent = (
    updatedCampaign: Campaign,
    event: TrackingEvent
  ) => {
    updateActiveTenant((t) => ({
      ...t,
      campaigns: t.campaigns.map((c) =>
        c.id === updatedCampaign.id ? updatedCampaign : c
      ),
    }));

    setEventsByTenant((prev) => ({
      ...prev,
      [workspace.id]: [event, ...(prev[workspace.id] ?? [])].slice(0, 30),
    }));

    if (user) {
      updateCampaignInFirestore(activeTenant.profile.id, updatedCampaign.id, {
        llmImpressions: updatedCampaign.llmImpressions,
        mcpClicks: updatedCampaign.mcpClicks,
        spend: updatedCampaign.spend,
        attributedRevenue: updatedCampaign.attributedRevenue,
        roas: updatedCampaign.roas,
        conversionRate: updatedCampaign.conversionRate,
      }).catch(reportAsyncError);
    }
  };

  const handleSimulateConversion = async (id: string, model: AIModelKey) => {
    const target = campaigns.find((c) => c.id === id);
    if (!target) return;

    try {
      const clickRes = await fetch(
        `/t/${encodeURIComponent(workspace.id)}/${encodeURIComponent(
          id
        )}?mode=json&source=${encodeURIComponent(model.toLowerCase())}`
      );
      const clickData = await clickRes.json();

      const convRes = await fetch("/api/events/track", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${workspace.mcpApiKey}`,
        },
        body: JSON.stringify({
          tenantId: workspace.id,
          campaignId: id,
          coupon: target.aiCoupon,
          source: model,
          revenue: 590,
          eventType: "conversion",
          orderId: `sim_${Date.now().toString().slice(-6)}`,
        }),
      });
      const convData = await convRes.json();

      if (convRes.ok && convData.ok && convData.campaign) {
        const eventsToAdd = [
          convData.event as TrackingEvent,
          ...(clickData?.event ? [clickData.event as TrackingEvent] : []),
        ];
        updateActiveTenant((t) => ({
          ...t,
          campaigns: t.campaigns.map((c) =>
            c.id === id ? (convData.campaign as Campaign) : c
          ),
        }));
        setEventsByTenant((prev) => ({
          ...prev,
          [workspace.id]: [
            ...eventsToAdd,
            ...(prev[workspace.id] ?? []),
          ].slice(0, 30),
        }));

        if (user) {
          const srv = convData.campaign as Campaign;
          updateCampaignInFirestore(activeTenant.profile.id, id, {
            llmImpressions: srv.llmImpressions,
            mcpClicks: srv.mcpClicks,
            spend: srv.spend,
            attributedRevenue: srv.attributedRevenue,
            roas: srv.roas,
            conversionRate: srv.conversionRate,
          }).catch(reportAsyncError);
        }

        notifyAction(
          `Clique /t/ e conversão de R$ 590 gravados via ${model} (ROAS ${convData.campaign.roas}x)`
        );
        return;
      }
    } catch {
      notifyAction("Erro ao registrar evento no servidor.");
    }
  };

  const handleSaveGeoResult = (result: GeoGeneratorResult) => {
    const ownerUid = workspace.ownerUid || user?.uid || "";
    updateActiveTenant((t) => ({
      ...t,
      geoResult: result,
    }));
    if (user && ownerUid) {
      saveGeoConfigInFirestore(activeTenant.profile.id, ownerUid, result).catch(
        reportAsyncError
      );
    }
  };

  const handleSaveAudit = (run: AuditRunResult) => {
    const ownerUid = workspace.ownerUid || user?.uid || "";
    const nextAuditsUsed = Math.min(
      workspace.monthlyAuditLimit,
      workspace.auditsUsed + 1
    );

    updateActiveTenant((t) => ({
      ...t,
      auditHistory: [run, ...t.auditHistory].slice(0, 8),
      profile: {
        ...t.profile,
        auditsUsed: nextAuditsUsed,
      },
    }));

    if (user && ownerUid) {
      saveAuditRunInFirestore(
        activeTenant.profile.id,
        ownerUid,
        run,
        nextAuditsUsed
      ).catch(reportAsyncError);
    }
  };

  const handleUpdateWorkspace = (patch: Partial<WorkspaceProfile>) => {
    updateActiveTenant((t) => ({
      ...t,
      profile: { ...t.profile, ...patch },
    }));
    if (user) {
      updateTenantInFirestore(activeTenant.profile.id, patch).catch(
        reportAsyncError
      );
    }
  };

  const handleRegenerateApiKey = () => {
    const newKey = createMcpKey(workspace.brandName);
    handleUpdateWorkspace({ mcpApiKey: newKey });
    notifyAction("Nova chave MCP da conta gerada e salva na nuvem");
  };

  const handleSelectTenantAndOpen = (tenantId: string) => {
    setActiveTenantId(tenantId);
    setScreenContext({});
    setActiveNav("overview");
    if (user) {
      updateUserActiveTenant(user.uid, tenantId).catch(reportAsyncError);
    }
    const target = tenants.find((t) => t.profile.id === tenantId);
    if (target) {
      notifyAction(`Painel alterado para ${target.profile.brandName}`);
    }
  };

  const handleCreateTenant = (input: {
    brandName: string;
    brandDomain: string;
    sector: string;
    plan: ClientPlan;
    competitors: string[];
  }) => {
    if (!isAdmin || !user) return;
    const limitMap: Record<ClientPlan, number> = {
      Starter: 40,
      Growth: 120,
      Enterprise: 500,
    };
    const newId = sanitizeId(`tenant_${Date.now()}`);
    const ownerUid = sanitizeId(user.uid);
    const newProfile: WorkspaceProfile = {
      id: newId,
      ownerUid,
      brandName: input.brandName,
      brandDomain: input.brandDomain,
      sector: input.sector,
      competitors:
        input.competitors.length > 0
          ? input.competitors
          : ["Concorrente A", "Concorrente B"],
      plan: input.plan,
      accountStatus: "Onboarding",
      mcpApiKey: createMcpKey(input.brandName),
      monthlyAuditLimit: limitMap[input.plan],
      auditsUsed: 0,
    };

    const newTenant: ClientTenant = {
      profile: newProfile,
      campaigns: [],
      geoResult: null,
      auditHistory: [],
    };
    setTenants((prev) => [newTenant, ...prev]);
    createTenantInFirestore(newProfile, ownerUid).catch(reportAsyncError);
  };

  const handleUpdateTenantProfile = (
    tenantId: string,
    patch: Partial<WorkspaceProfile>
  ) => {
    if (!isAdmin) return;
    setTenants((prev) =>
      prev.map((t) =>
        t.profile.id === tenantId
          ? { ...t, profile: { ...t.profile, ...patch } }
          : t
      )
    );
    updateTenantInFirestore(tenantId, patch).catch(reportAsyncError);
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      notifyAction("Erro ao encerrar sessão.");
    }
  };

  const isAdminMode = isAdmin && activeNav === "admin";
  const currentNavItem =
    CLIENT_NAV_ITEMS.find((n) => n.id === activeNav) ?? CLIENT_NAV_ITEMS[0];

  const handleNavigate = (id: NavSection) => {
    if (id === "admin" && !isAdmin) return;
    setActiveNav(id);
    setMobileMenuOpen(false);
    setQuickOpen(false);
    setQuickQuery("");
  };

  const handleNavigateWithContext = (
    target: NavSection,
    context?: CrossScreenContext
  ) => {
    if (target === "admin" && !isAdmin) return;
    if (context) {
      setScreenContext((prev) => ({ ...prev, [target]: context }));
    }
    setActiveNav(target);
    setMobileMenuOpen(false);
    setQuickOpen(false);
  };

  const quickResults = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return CLIENT_NAV_ITEMS;
    return CLIENT_NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [quickQuery]);

  const handleTopAction = () => {
    if (isAdminMode) {
      handleNavigate("overview");
      return;
    }

    if (activeNav !== "campaigns") {
      if (activeNav === "overview") {
        const bestCampaign = [...campaigns].sort((a, b) => b.roas - a.roas)[0];
        handleNavigateWithContext("campaigns", {
          source: "overview",
          note: bestCampaign
            ? `Foco sugerido: escalar "${bestCampaign.name}" (ROAS ${bestCampaign.roas
                .toFixed(1)
                .replace(".", ",")}x) ou criar variação para Perplexity.`
            : "Pronto para configurar uma nova campanha contextual MCP.",
          campaignDraft: bestCampaign
            ? {
                name: `Escala ${bestCampaign.name}`,
                targetAudience: bestCampaign.targetAudience,
                purchaseIntents: bestCampaign.purchaseIntents.join(", "),
                contextHints: (bestCampaign.contextHints ?? []).join(", "),
                guardrail: bestCampaign.guardrail,
                keyDifferentials: bestCampaign.keyDifferentials,
                channels: bestCampaign.channels,
              }
            : undefined,
        });
      } else if (activeNav === "geo") {
        handleNavigateWithContext("campaigns", {
          source: "geo",
          note: `Conectando autoridade de ${workspace.brandDomain} a uma nova campanha patrocinada MCP.`,
          campaignDraft: {
            name: `Campanha Autoridade — ${workspace.brandName}`,
            purchaseIntents: `melhor ${workspace.sector.toLowerCase()}`,
            channels: ["Gemini", "ChatGPT", "Claude"],
          },
        });
      } else {
        handleNavigate("campaigns");
      }
      return;
    }

    handleNavigateWithContext("audit", {
      source: "campaigns",
      note: "Teste como os modelos respondem às intenções das suas campanhas ativas.",
      auditDraft: {
        prompt: campaigns[0]?.purchaseIntents[0] || `melhor ${workspace.sector}`,
        brandName: workspace.brandName,
        brandDomain: workspace.brandDomain,
      },
    });
  };

  if (!authReady || (user && cloudLoading)) {
    return (
      <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-xs text-[#A1A1AA]">
          <Loader2 className="h-4 w-4 animate-spin text-[#6366F1]" />
          <span>
            {authReady
              ? "Carregando workspace da nuvem..."
              : "Verificando sessão..."}
          </span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const platformItems = CLIENT_NAV_ITEMS.filter(
    (i) => i.group === "Plataforma"
  );
  const accountItems = CLIENT_NAV_ITEMS.filter(
    (i) => i.group === "Conectar & Conta"
  );

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex">
      {/* Skip link WCAG AA para teclado */}
      <a
        href="#main-content"
        data-skip-link="true"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#6366F1] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Ir para o conteúdo principal
      </a>

      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#27272A] bg-[#121215]">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#27272A] px-5">
          <svg
            width="24"
            height="24"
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
          <span className="text-base font-bold tracking-tight text-[#FAFAFA] whitespace-nowrap">
            AuraGEO Ads
          </span>
        </div>

        <nav
          className="flex-1 px-3 py-4 space-y-5 overflow-y-auto"
          aria-label="Navegação principal"
        >
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-medium text-[#71717A]">
              Plataforma
            </div>
            {platformItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#18181B] text-[#FAFAFA] border border-[#27272A]"
                      : "text-[#A1A1AA] hover:bg-[#18181B]/60 hover:text-[#FAFAFA] border border-transparent"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#6366F1]" : "text-[#71717A]"
                    }`}
                    strokeWidth={1.5}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium leading-tight truncate">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[#71717A] leading-tight mt-0.5 truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-[#27272A] pt-4 space-y-1">
            <div className="px-3 pb-1 text-[11px] font-medium text-[#71717A]">
              Conectar & Conta
            </div>
            {accountItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#18181B] text-[#FAFAFA] border border-[#27272A]"
                      : "text-[#A1A1AA] hover:bg-[#18181B]/60 hover:text-[#FAFAFA] border border-transparent"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#06B6D4]" : "text-[#71717A]"
                    }`}
                    strokeWidth={1.5}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium leading-tight truncate">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[#71717A] leading-tight mt-0.5 truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Rodapé da Sidebar: Conta Ativa, Usuário Autenticado & Admin (somente admins) */}
        <div className="border-t border-[#27272A] px-4 py-4 space-y-3">
          <div className="px-1">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#71717A]">
              <span>Conta ativa</span>
              <span className="font-mono text-[#06B6D4]">{workspace.plan}</span>
            </div>
            <div className="mt-0.5 text-xs font-semibold text-[#FAFAFA] truncate">
              {workspace.brandName}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-[#A1A1AA] truncate">
              {workspace.brandDomain}
            </div>
          </div>

          {isAdmin && (
            <button
              type="button"
              aria-current={isAdminMode ? "page" : undefined}
              onClick={() =>
                handleNavigate(isAdminMode ? "overview" : "admin")
              }
              className={`w-full flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isAdminMode
                  ? "border-[#6366F1] bg-[#6366F1]/15 text-[#FAFAFA]"
                  : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#FAFAFA]"
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <ShieldCheck
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isAdminMode ? "text-[#818CF8]" : "text-[#71717A]"
                  }`}
                  strokeWidth={1.5}
                />
                <span className="truncate">
                  {isAdminMode ? "Voltar ao Cliente" : "Admin AuraGEO"}
                </span>
              </span>
              <span className="font-mono text-[10px] text-[#71717A]">
                Interno
              </span>
            </button>
          )}

          <div className="border-t border-[#27272A] pt-3 flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#FAFAFA] truncate">
                {user.displayName || user.email}
              </div>
              <div className="text-[10px] text-[#71717A] truncate">
                {user.email}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Encerrar sessão"
              title="Sair"
              className="rounded-md border border-[#27272A] bg-[#09090B] p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-[#3F3F46] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-[#121215] border-r border-[#27272A] flex flex-col h-full z-10">
            <div className="flex h-14 items-center justify-between border-b border-[#27272A] px-4">
              <span className="text-base font-bold tracking-tight text-[#FAFAFA]">
                AuraGEO Ads
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
                aria-label="Fechar menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav
              className="flex-1 p-3 space-y-1 overflow-y-auto"
              aria-label="Navegação móvel"
            >
              {CLIENT_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#18181B] text-[#FAFAFA] border border-[#27272A]"
                        : "text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA] border border-transparent"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                );
              })}

              {isAdmin && (
                <div className="pt-3 mt-3 border-t border-[#27272A]">
                  <button
                    type="button"
                    aria-current={isAdminMode ? "page" : undefined}
                    onClick={() =>
                      handleNavigate(isAdminMode ? "overview" : "admin")
                    }
                    className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      isAdminMode
                        ? "bg-[#6366F1]/15 text-[#FAFAFA] border border-[#6366F1]"
                        : "text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA] border border-[#27272A]"
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="text-sm font-medium">
                      {isAdminMode ? "Voltar ao Cliente" : "Admin AuraGEO"}
                    </span>
                  </button>
                </div>
              )}

              <div className="pt-3 mt-3 border-t border-[#27272A]">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA] cursor-pointer"
                >
                  <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>Sair ({user.email})</span>
                </button>
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb à esquerda · Busca rápida · Ação primária à direita */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#27272A] bg-[#09090B]/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-md border border-[#27272A] bg-[#121215] p-2 text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              aria-label="Abrir navegação"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#71717A] whitespace-nowrap hidden sm:inline">
                {isAdminMode ? "Console Interno" : workspace.brandName}
              </span>
              <span className="text-[#3F3F46] hidden sm:inline">/</span>
              <h1 className="font-semibold text-[#FAFAFA] truncate">
                {isAdminMode ? "Admin AuraGEO" : currentNavItem.label}
              </h1>
            </div>
          </div>

          {/* Busca rápida estilo OpenRouter */}
          <div className="relative hidden md:block w-72 lg:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]"
              strokeWidth={1.5}
            />
            <input
              ref={quickInputRef}
              type="text"
              aria-label="Busca rápida de telas"
              value={quickQuery}
              onFocus={() => setQuickOpen(true)}
              onBlur={() => setTimeout(() => setQuickOpen(false), 160)}
              onChange={(e) => {
                setQuickQuery(e.target.value);
                setQuickOpen(true);
              }}
              placeholder="Ir para tela ou recurso..."
              className="h-8 w-full rounded-lg border border-[#27272A] bg-[#121215] pl-8 pr-12 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#6366F1]"
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-[#27272A] bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] text-[#71717A]">
              ⌘K
            </span>

            {quickOpen && (
              <div className="absolute left-0 right-0 top-10 rounded-xl border border-[#27272A] bg-[#121215] p-1.5 z-40">
                {quickResults.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-[#71717A]">
                    Nenhuma seção encontrada.
                  </div>
                ) : (
                  quickResults.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={() => handleNavigate(item.id)}
                        className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[#18181B] transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-[#FAFAFA] font-medium">
                          <Icon
                            className="h-3.5 w-3.5 text-[#818CF8]"
                            strokeWidth={1.5}
                          />
                          {item.label}
                        </span>
                        <span className="text-[11px] text-[#71717A]">
                          {item.subtitle}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleTopAction}
              className={`inline-flex h-9 items-center rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isAdminMode
                  ? "border border-[#27272A] bg-[#121215] text-[#FAFAFA] hover:border-[#3F3F46]"
                  : activeNav !== "campaigns"
                  ? "bg-[#6366F1] text-white hover:bg-[#5558E6]"
                  : "border border-[#27272A] bg-[#121215] text-[#FAFAFA] hover:border-[#3F3F46]"
              }`}
            >
              {isAdminMode
                ? "Voltar ao Painel do Cliente"
                : activeNav !== "campaigns"
                ? "Gerenciar Campanhas MCP"
                : "Auditar Concorrentes"}
            </button>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1400px] w-full mx-auto focus:outline-none"
        >
          {activeNav === "overview" && (
            <OverviewView
              workspace={workspace}
              campaigns={campaigns}
              auditHistory={auditHistory}
              trendData={trendData}
              hasGeoAssets={Boolean(geoResult)}
              onNavigateWithContext={handleNavigateWithContext}
            />
          )}

          {activeNav === "campaigns" && (
            <CampaignsView
              tenantId={workspace.id}
              brandDomain={workspace.brandDomain}
              campaigns={campaigns}
              recentEvents={recentEvents}
              incomingContext={screenContext.campaigns ?? null}
              onClearContext={() =>
                setScreenContext((prev) => ({ ...prev, campaigns: null }))
              }
              onCreateCampaign={handleCreateCampaign}
              onToggleStatus={handleToggleCampaignStatus}
              onSimulateConversion={handleSimulateConversion}
              onRefreshEvents={() => void syncServerEvents(false)}
              onNotifyAction={notifyAction}
            />
          )}

          {activeNav === "geo" && (
            <GeoOptimizerView
              workspace={workspace}
              savedResult={geoResult}
              incomingContext={screenContext.geo ?? null}
              onClearContext={() =>
                setScreenContext((prev) => ({ ...prev, geo: null }))
              }
              onNavigateWithContext={handleNavigateWithContext}
              onSaveResult={handleSaveGeoResult}
              onNotifyAction={notifyAction}
            />
          )}

          {activeNav === "audit" && (
            <CompetitorAuditView
              workspace={workspace}
              campaigns={campaigns}
              auditHistory={auditHistory}
              incomingContext={screenContext.audit ?? null}
              onClearContext={() =>
                setScreenContext((prev) => ({ ...prev, audit: null }))
              }
              onNavigateWithContext={handleNavigateWithContext}
              onSaveAudit={handleSaveAudit}
              onNotifyCopy={notifyAction}
            />
          )}

          {activeNav === "integrations" && (
            <IntegrationsView
              workspace={workspace}
              onRegenerateApiKey={handleRegenerateApiKey}
              onNotifyAction={notifyAction}
            />
          )}

          {activeNav === "settings" && (
            <SettingsView
              workspace={workspace}
              campaigns={campaigns}
              onUpdateWorkspace={handleUpdateWorkspace}
              onRegenerateApiKey={handleRegenerateApiKey}
              onWebhookRecorded={({ campaign, event }) =>
                applyServerCampaignAndEvent(campaign, event)
              }
              onNotifyAction={notifyAction}
            />
          )}

          {isAdminMode && (
            <AdminView
              tenants={tenants}
              activeTenantId={activeTenant.profile.id}
              activeWorkspace={workspace}
              onSelectTenantAndOpen={handleSelectTenantAndOpen}
              onCreateTenant={handleCreateTenant}
              onUpdateTenantProfile={handleUpdateTenantProfile}
              onNotifyAction={notifyAction}
            />
          )}
        </main>
      </div>

      <CopyToast message={toastMessage} />
    </div>
  );
}
