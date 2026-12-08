import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import {
  BarChart3,
  FileCode2,
  Layers,
  Menu,
  Radar,
  X,
} from "lucide-react";
import {
  CITATION_TREND_30D,
  DEFAULT_WORKSPACE,
  INITIAL_CAMPAIGNS,
} from "./data/mockSeed";
import type {
  AuditRunResult,
  Campaign,
  GeoGeneratorResult,
  NavSection,
  WorkspaceProfile,
} from "./types";
import { OverviewView } from "./views/OverviewView";
import { CampaignsView } from "./views/CampaignsView";
import { GeoOptimizerView } from "./views/GeoOptimizerView";
import { CompetitorAuditView } from "./views/CompetitorAuditView";

const STORAGE_KEYS = {
  campaigns: "aurageo_campaigns_v1",
  geo: "aurageo_geo_result_v1",
  audits: "aurageo_audits_v1",
  workspace: "aurageo_workspace_v1",
};

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  subtitle: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  {
    id: "overview",
    label: "Visão Geral",
    subtitle: "Dashboard Executivo",
    icon: BarChart3,
  },
  {
    id: "campaigns",
    label: "Campanhas & MCP",
    subtitle: "AI Ads e UTM",
    icon: Layers,
  },
  {
    id: "geo",
    label: "GEO & WebMCP",
    subtitle: "llms.txt e Autoridade",
    icon: FileCode2,
  },
  {
    id: "audit",
    label: "Auditoria de IAs",
    subtitle: "Simulador de Prompts",
    icon: Radar,
  },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [workspace] = useState<WorkspaceProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.workspace);
      return saved ? JSON.parse(saved) : DEFAULT_WORKSPACE;
    } catch {
      return DEFAULT_WORKSPACE;
    }
  });

  const [campaigns, setCampaigns] = useState<Campaign[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.campaigns);
      return saved ? JSON.parse(saved) : INITIAL_CAMPAIGNS;
    } catch {
      return INITIAL_CAMPAIGNS;
    }
  });

  const [geoResult, setGeoResult] = useState<GeoGeneratorResult | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.geo);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [auditHistory, setAuditHistory] = useState<AuditRunResult[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.audits);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.campaigns, JSON.stringify(campaigns));
    } catch {
      // Ignore storage quota errors
    }
  }, [campaigns]);

  useEffect(() => {
    if (geoResult) {
      try {
        localStorage.setItem(STORAGE_KEYS.geo, JSON.stringify(geoResult));
      } catch {
        // Ignore
      }
    }
  }, [geoResult]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.audits,
        JSON.stringify(auditHistory.slice(0, 8))
      );
    } catch {
      // Ignore
    }
  }, [auditHistory]);

  const handleCreateCampaign = (newCampaign: Campaign) => {
    setCampaigns((prev) => [newCampaign, ...prev]);
  };

  const handleToggleCampaignStatus = (id: string) => {
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: c.status === "Ativa" ? "Pausada" : "Ativa" }
          : c
      )
    );
  };

  const handleSaveAudit = (run: AuditRunResult) => {
    setAuditHistory((prev) => [run, ...prev].slice(0, 8));
  };

  const currentNavItem =
    NAV_ITEMS.find((n) => n.id === activeNav) ?? NAV_ITEMS[0];

  const handleNavigate = (id: NavSection) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex">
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

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#6366F1]/15 text-[#FAFAFA] border border-[#6366F1]/35"
                    : "text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA] border border-transparent"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-[#818CF8]" : "text-[#71717A]"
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
        </nav>

        <div className="border-t border-[#27272A] p-4">
          <div className="rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2.5">
            <div className="text-[11px] text-[#71717A]">Conta monitorada</div>
            <div className="mt-0.5 text-xs font-semibold text-[#FAFAFA] truncate">
              {workspace.brandName}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-[#06B6D4] truncate">
              {workspace.brandDomain}
            </div>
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
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#6366F1]/15 text-[#FAFAFA] border border-[#6366F1]/35"
                        : "text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA] border border-transparent"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb à esquerda · Ação primária à direita */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#27272A] bg-[#09090B]/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-md border border-[#27272A] bg-[#121215] p-2 text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              aria-label="Abrir navegação"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#71717A] whitespace-nowrap hidden sm:inline">
                {workspace.brandName}
              </span>
              <span className="text-[#3F3F46] hidden sm:inline">/</span>
              <h1 className="font-semibold text-[#FAFAFA] truncate">
                {currentNavItem.label}
              </h1>
              <span className="text-[#52525B] hidden md:inline" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-[#A1A1AA] hidden md:inline whitespace-nowrap">
                {currentNavItem.subtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeNav !== "campaigns" ? (
              <button
                type="button"
                onClick={() => handleNavigate("campaigns")}
                className="inline-flex h-9 items-center rounded-lg bg-[#6366F1] px-3.5 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Gerenciar Campanhas MCP
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigate("audit")}
                className="inline-flex h-9 items-center rounded-lg border border-[#27272A] bg-[#121215] px-3.5 text-xs font-medium text-[#FAFAFA] hover:border-[#3F3F46] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Auditar Concorrentes
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1400px] w-full mx-auto">
          {activeNav === "overview" && (
            <OverviewView
              workspace={workspace}
              campaigns={campaigns}
              trendData={CITATION_TREND_30D}
              onNavigateCampaigns={() => handleNavigate("campaigns")}
            />
          )}

          {activeNav === "campaigns" && (
            <CampaignsView
              campaigns={campaigns}
              onCreateCampaign={handleCreateCampaign}
              onToggleStatus={handleToggleCampaignStatus}
            />
          )}

          {activeNav === "geo" && (
            <GeoOptimizerView
              workspace={workspace}
              savedResult={geoResult}
              onSaveResult={setGeoResult}
            />
          )}

          {activeNav === "audit" && (
            <CompetitorAuditView
              workspace={workspace}
              auditHistory={auditHistory}
              onSaveAudit={handleSaveAudit}
            />
          )}
        </main>
      </div>
    </div>
  );
}
