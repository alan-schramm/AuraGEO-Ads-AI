import { useState } from "react";
import type { ComponentType } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Database,
  Download,
  Eye,
  FileCode2,
  FileJson,
  Globe,
  Layers,
  Link2,
  MousePointerClick,
  Palette,
  Pause,
  Play,
  Plus,
  Radar,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Terminal,
  TrendingUp,
  Wrench,
} from "lucide-react";
import {
  AI_MODEL_CONFIG,
  ModelBadge,
  ModelProviderIcon,
} from "../components/ModelBadge";
import type { AIModelKey } from "../types";

interface DesignSystemViewProps {
  onNotifyAction: (message: string) => void;
}

interface ColorToken {
  name: string;
  hex: string;
  role: string;
  usage: string;
  category: "Superfícies" | "Acentos" | "Tipografia";
}

const COLOR_TOKENS: ColorToken[] = [
  {
    name: "Obsidian Canvas",
    hex: "#09090B",
    role: "Fundo Principal",
    usage: "Viewport geral, fundo de inputs e blocos de código.",
    category: "Superfícies",
  },
  {
    name: "Slate Surface",
    hex: "#121215",
    role: "Cards & Sidebar",
    usage: "Superfície única de cards de KPI, painéis, modais e menu lateral.",
    category: "Superfícies",
  },
  {
    name: "Zinc Elevated",
    hex: "#18181B",
    role: "Hover & Segmentos",
    usage: "Estado ativo de abas, linhas selecionadas e botões secundários.",
    category: "Superfícies",
  },
  {
    name: "Hairline Border",
    hex: "#27272A",
    role: "Bordas 1px",
    usage: "Contorno sutil de 1px em todos os cards, tabelas e divisórias.",
    category: "Superfícies",
  },
  {
    name: "Índigo Elétrico",
    hex: "#6366F1",
    role: "Ação Primária / IA",
    usage: "CTAs principais, navegação ativa, Gemini e controles MCP.",
    category: "Acentos",
  },
  {
    name: "Ciano Neural",
    hex: "#06B6D4",
    role: "GEO & WebMCP",
    usage: "Badges de protocolo, links UTM, séries de dados e diagnósticos.",
    category: "Acentos",
  },
  {
    name: "Esmeralda ROI",
    hex: "#10B981",
    role: "ROAS & Ativo",
    usage: "Receita atribuída, ROAS, cupons exclusivos e status Ativo.",
    category: "Acentos",
  },
  {
    name: "Âmbar Alerta",
    hex: "#F59E0B",
    role: "Atenção / Ausência",
    usage: "Alertas de ausência orgânica na auditoria e estados de atenção.",
    category: "Acentos",
  },
  {
    name: "Branco Gelo",
    hex: "#FAFAFA",
    role: "Texto Principal",
    usage: "Títulos, números de KPIs e rótulos em destaque.",
    category: "Tipografia",
  },
  {
    name: "Cinza Médio",
    hex: "#A1A1AA",
    role: "Texto Secundário",
    usage: "Subtítulos, descrições de apoio e cabeçalhos de tabela.",
    category: "Tipografia",
  },
  {
    name: "Cinza Muted",
    hex: "#71717A",
    role: "Metadados",
    usage: "Timestamps, notas auxiliares e numeração de suporte.",
    category: "Tipografia",
  },
];

const SYSTEM_ICONS: Array<{
  name: string;
  group: "Navegação" | "Telemetria & IA" | "Ações & Código";
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { name: "BarChart3", group: "Navegação", icon: BarChart3 },
  { name: "Layers", group: "Navegação", icon: Layers },
  { name: "FileCode2", group: "Navegação", icon: FileCode2 },
  { name: "Radar", group: "Navegação", icon: Radar },
  { name: "Palette", group: "Navegação", icon: Palette },
  { name: "Bot", group: "Telemetria & IA", icon: Bot },
  { name: "TrendingUp", group: "Telemetria & IA", icon: TrendingUp },
  { name: "ArrowUpRight", group: "Telemetria & IA", icon: ArrowUpRight },
  { name: "Database", group: "Telemetria & IA", icon: Database },
  { name: "ShieldCheck", group: "Telemetria & IA", icon: ShieldCheck },
  { name: "ShieldAlert", group: "Telemetria & IA", icon: ShieldAlert },
  { name: "CheckCircle2", group: "Telemetria & IA", icon: CheckCircle2 },
  { name: "AlertCircle", group: "Telemetria & IA", icon: AlertCircle },
  { name: "Globe", group: "Telemetria & IA", icon: Globe },
  { name: "Terminal", group: "Ações & Código", icon: Terminal },
  { name: "Code2", group: "Ações & Código", icon: Code2 },
  { name: "FileJson", group: "Ações & Código", icon: FileJson },
  { name: "Link2", group: "Ações & Código", icon: Link2 },
  { name: "Tag", group: "Ações & Código", icon: Tag },
  { name: "MousePointerClick", group: "Ações & Código", icon: MousePointerClick },
  { name: "Copy", group: "Ações & Código", icon: Copy },
  { name: "Download", group: "Ações & Código", icon: Download },
  { name: "Search", group: "Ações & Código", icon: Search },
  { name: "Plus", group: "Ações & Código", icon: Plus },
  { name: "Play", group: "Ações & Código", icon: Play },
  { name: "Pause", group: "Ações & Código", icon: Pause },
  { name: "RefreshCw", group: "Ações & Código", icon: RefreshCw },
  { name: "Eye", group: "Ações & Código", icon: Eye },
  { name: "Send", group: "Ações & Código", icon: Send },
  { name: "Wrench", group: "Ações & Código", icon: Wrench },
  { name: "ArrowRight", group: "Ações & Código", icon: ArrowRight },
];

const AI_MODELS: AIModelKey[] = [
  "ChatGPT",
  "Gemini",
  "Claude",
  "Perplexity",
  "Grok",
];

export function DesignSystemView({ onNotifyAction }: DesignSystemViewProps) {
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [iconFilter, setIconFilter] = useState<
    "Todos" | "Navegação" | "Telemetria & IA" | "Ações & Código"
  >("Todos");

  const handleCopyToken = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement("textarea");
      el.value = value;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopiedToken(key);
    onNotifyAction(label);
    setTimeout(() => setCopiedToken(null), 1500);
  };

  const filteredIcons = SYSTEM_ICONS.filter(
    (item) => iconFilter === "Todos" || item.group === iconFilter
  );

  return (
    <div className="space-y-8">
      {/* Cabeçalho do Design System */}
      <section className="rounded-xl border border-[#27272A] bg-[#121215] p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
            Sistema de Design AuraGEO
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-0.5 max-w-2xl leading-relaxed">
            Superfícies planas com divisórias de 1px sem sombras pesadas, logos originais dos modelos de IA, tipografia tabular para dados financeiros e biblioteca padronizada de ícones.
          </p>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-[#A1A1AA] shrink-0">
          <span className="rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1">
            Plus Jakarta Sans
          </span>
          <span className="rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-[#06B6D4]">
            JetBrains Mono
          </span>
        </div>
      </section>

      {/* 1. Paleta de Cores & Tokens */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#FAFAFA]">
              01. Paleta de Cores e Tokens Semânticos
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Clique em qualquer token para copiar o código hexadecimal oficial.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#71717A]">
            {COLOR_TOKENS.length} tokens · 60-30-10
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {COLOR_TOKENS.map((token) => (
            <button
              key={token.hex}
              type="button"
              onClick={() =>
                handleCopyToken(
                  token.hex,
                  token.hex,
                  `Cor ${token.hex} (${token.name}) copiada`
                )
              }
              className="group text-left rounded-xl border border-[#27272A] bg-[#121215] p-3.5 hover:border-[#3F3F46] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div
                  className="h-9 w-9 rounded-lg border border-[#27272A] shrink-0"
                  style={{ backgroundColor: token.hex }}
                />
                <div className="flex items-center gap-1.5 font-mono text-xs text-[#FAFAFA]">
                  <span>{token.hex}</span>
                  {copiedToken === token.hex ? (
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#71717A] group-hover:text-[#FAFAFA]" />
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#FAFAFA]">
                  {token.name}
                </span>
                <span className="text-[11px] text-[#06B6D4]">{token.role}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#A1A1AA]">
                {token.usage}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* 2. Provedores de IA (OpenRouter-style) */}
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#FAFAFA]">
            02. Logos Oficiais dos Modelos & Provedores de IA
          </h3>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Logos vetoriais originais de OpenAI (ChatGPT), Google Gemini, Anthropic (Claude), Perplexity e xAI (Grok).
          </p>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#27272A] bg-[#09090B]/60 text-[11px] font-medium text-[#A1A1AA]">
                <th className="py-2.5 pl-5 pr-3">Motor / Provedor</th>
                <th className="py-2.5 px-3">Ícone 16px</th>
                <th className="py-2.5 px-3">Badge Padrão</th>
                <th className="py-2.5 px-3">Badge Compacto</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Acento Hex</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A] text-xs">
              {AI_MODELS.map((model) => {
                const cfg = AI_MODEL_CONFIG[model];
                return (
                  <tr key={model} className="hover:bg-[#18181B]/60">
                    <td className="py-3 pl-5 pr-3">
                      <span className="font-medium text-[#FAFAFA]">
                        {cfg.label}
                      </span>
                      <span className="mx-1.5 text-[#52525B]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#71717A]">{cfg.provider}</span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#27272A] bg-[#09090B]">
                        <ModelProviderIcon model={model} size={15} />
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <ModelBadge model={model} showProvider />
                    </td>
                    <td className="py-3 px-3">
                      <ModelBadge model={model} compact />
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono tabular-nums">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyToken(
                            `model_${model}`,
                            cfg.accentHex,
                            `Cor ${cfg.accentHex} (${cfg.label}) copiada`
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-[#D4D4D8] hover:text-[#FAFAFA] cursor-pointer"
                      >
                        <span
                          className="h-2 w-2 rounded-[2px]"
                          style={{ backgroundColor: cfg.accentHex }}
                        />
                        <span>{cfg.accentHex}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Biblioteca de Ícones Lucide (1.5px) */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#FAFAFA]">
              03. Biblioteca de Ícones (Lucide · Traço 1.5px)
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Ícones funcionais de alta precisão usados na navegação, telemetria e ações de código.
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-lg border border-[#27272A] bg-[#121215] p-0.5 w-fit">
            {(
              [
                "Todos",
                "Navegação",
                "Telemetria & IA",
                "Ações & Código",
              ] as const
            ).map((group) => (
              <button
                key={group}
                type="button"
                onClick={() => setIconFilter(group)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  iconFilter === group
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                }`}
              >
                {group}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
          {filteredIcons.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() =>
                  handleCopyToken(
                    `icon_${item.name}`,
                    item.name,
                    `Ícone ${item.name} copiado`
                  )
                }
                className="group flex flex-col items-center justify-center gap-2 rounded-xl border border-[#27272A] bg-[#121215] px-2 py-3.5 hover:border-[#6366F1]/50 hover:bg-[#18181B] transition-colors cursor-pointer"
              >
                <Icon
                  className="h-4 w-4 text-[#D4D4D8] group-hover:text-[#FAFAFA]"
                  strokeWidth={1.5}
                />
                <span className="font-mono text-[10px] text-[#A1A1AA] group-hover:text-[#FAFAFA] truncate max-w-full">
                  {copiedToken === `icon_${item.name}` ? "Copiado" : item.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Tipografia & Padrões de Controles */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#FAFAFA]">
            04. Tipografia e Números Tabulares
          </h3>
          <div className="divide-y divide-[#27272A]">
            <div className="pb-3">
              <div className="text-[11px] font-mono text-[#71717A] mb-1">
                Heading · Plus Jakarta Sans 600 · 16px
              </div>
              <div className="text-base font-semibold text-[#FAFAFA] tracking-tight">
                Diagnóstico Executivo de Citações & ROAS
              </div>
            </div>
            <div className="py-3">
              <div className="text-[11px] font-mono text-[#71717A] mb-1">
                Body · Plus Jakarta Sans 400 · 14px
              </div>
              <p className="text-sm text-[#D4D4D8] leading-relaxed">
                Dados estruturados garantem leitura confiável por crawlers de LLM e agentes autônomos.
              </p>
            </div>
            <div className="pt-3">
              <div className="text-[11px] font-mono text-[#71717A] mb-1">
                Telemetry & Code · JetBrains Mono · tabular-nums
              </div>
              <div className="flex flex-wrap items-center gap-4 font-mono text-sm tabular-nums">
                <span className="text-[#10B981] font-semibold">8,1x ROAS</span>
                <span className="text-[#FAFAFA]">R$ 98.400</span>
                <span className="text-[#06B6D4]">GEMINI15</span>
                <span className="text-[#A1A1AA]">34,8%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-[#27272A] bg-[#121215] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#FAFAFA]">
            05. Controles e Botões Padrão
          </h3>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                className="h-9 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors"
              >
                Ação Primária (Índigo)
              </button>
              <button
                type="button"
                className="h-9 rounded-lg border border-[#27272A] bg-[#09090B] px-4 text-xs font-medium text-[#FAFAFA] hover:border-[#3F3F46] transition-colors"
              >
                Secundário (Borda 1px)
              </button>
              <button
                type="button"
                className="h-9 rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-4 text-xs font-medium text-[#10B981]"
              >
                Conversão / Sucesso
              </button>
              <button
                type="button"
                className="h-9 rounded-lg border border-[#06B6D4]/40 bg-[#06B6D4]/10 px-4 text-xs font-medium text-[#22D3EE]"
              >
                Protocolo WebMCP
              </button>
            </div>

            <div className="border-t border-[#27272A] pt-3.5 text-xs text-[#A1A1AA] leading-relaxed">
              Regra de elevação: todos os contêineres utilizam{" "}
              <span className="font-mono text-[#FAFAFA]">border-[#27272A]</span>{" "}
              sobre <span className="font-mono text-[#FAFAFA]">#09090B</span> ou{" "}
              <span className="font-mono text-[#FAFAFA]">#121215</span>, evitando caixas aninhadas, bordas espessas assimétricas e sombras difusas.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
