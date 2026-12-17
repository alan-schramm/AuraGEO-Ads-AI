import { useMemo, useState } from "react";
import { BarChart2, TrendingUp } from "lucide-react";
import { AI_MODEL_CONFIG, ModelProviderIcon } from "./ModelBadge";
import type { CitationTrendPoint } from "../types";

type SeriesKey = "ChatGPT" | "Gemini" | "Claude" | "Perplexity";

const SERIES_ORDER: SeriesKey[] = ["Gemini", "ChatGPT", "Claude", "Perplexity"];

interface CitationChartProps {
  data: CitationTrendPoint[];
}

export function CitationChart({ data }: CitationChartProps) {
  const [range, setRange] = useState<"14d" | "30d">("30d");
  const [chartMode, setChartMode] = useState<"line" | "stacked">("stacked");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [visibleSeries, setVisibleSeries] = useState<Record<SeriesKey, boolean>>({
    Gemini: true,
    ChatGPT: true,
    Claude: true,
    Perplexity: true,
  });

  const filteredData = useMemo(() => {
    if (range === "14d") {
      return data.slice(-7);
    }
    return data;
  }, [data, range]);

  const activeKeys = SERIES_ORDER.filter((k) => visibleSeries[k]);

  // Period totals & shares for the OpenRouter-style summary strip
  const summaryStats = useMemo(() => {
    const totals: Record<SeriesKey, number> = {
      Gemini: 0,
      ChatGPT: 0,
      Claude: 0,
      Perplexity: 0,
    };
    for (const point of filteredData) {
      for (const k of SERIES_ORDER) {
        totals[k] += point[k];
      }
    }
    const grandTotal = activeKeys.reduce((acc, k) => acc + totals[k], 0);
    return { totals, grandTotal };
  }, [filteredData, activeKeys]);

  const width = 760;
  const height = 256;
  const padding = { top: 16, right: 16, bottom: 30, left: 44 };
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const maxVal = useMemo(() => {
    let max = 100;
    if (chartMode === "stacked") {
      for (const point of filteredData) {
        const sum = activeKeys.reduce((acc, k) => acc + point[k], 0);
        if (sum > max) max = sum;
      }
      return Math.ceil(max / 100) * 100;
    }
    for (const point of filteredData) {
      for (const k of activeKeys) {
        if (point[k] > max) max = point[k];
      }
    }
    return Math.ceil(max / 50) * 50;
  }, [filteredData, activeKeys, chartMode]);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t));

  const getX = (index: number) => {
    if (filteredData.length <= 1) return padding.left + plotW / 2;
    if (chartMode === "stacked") {
      const slot = plotW / filteredData.length;
      return padding.left + index * slot + slot / 2;
    }
    return padding.left + (index / (filteredData.length - 1)) * plotW;
  };

  const getY = (value: number) => {
    return padding.top + plotH - (value / maxVal) * plotH;
  };

  const buildPath = (key: SeriesKey) => {
    return filteredData
      .map((point, idx) => {
        const x = getX(idx);
        const y = getY(point[key]);
        return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");
  };

  const buildAreaPath = (key: SeriesKey) => {
    if (filteredData.length === 0) return "";
    const line = buildPath(key);
    const lastX = getX(filteredData.length - 1).toFixed(1);
    const firstX = getX(0).toFixed(1);
    const baseY = (padding.top + plotH).toFixed(1);
    return `${line} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  };

  const toggleSeries = (key: SeriesKey) => {
    if (visibleSeries[key] && activeKeys.length === 1) return;
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activePoint =
    hoverIndex !== null && filteredData[hoverIndex]
      ? filteredData[hoverIndex]
      : null;

  const activePointTotal = activePoint
    ? activeKeys.reduce((acc, k) => acc + activePoint[k], 0)
    : 0;

  const barWidth = Math.max(
    12,
    Math.min(30, (plotW / Math.max(filteredData.length, 1)) * 0.62)
  );

  return (
    <div className="rounded-xl border border-[#27272A] bg-[#121215] overflow-hidden">
      {/* Header estilo OpenRouter: Título à esquerda + Controles de visualização à direita */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#27272A] px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
              Recomendações por Motor de IA
            </h2>
            <span className="font-mono text-xs text-[#06B6D4] tabular-nums">
              {summaryStats.grandTotal.toLocaleString("pt-BR")} citações
            </span>
          </div>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Distribuição e evolução diária da marca entre ChatGPT, Gemini, Claude e Perplexity
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Modo de Gráfico: Barras Empilhadas (OpenRouter) vs Linha */}
          <div className="inline-flex rounded-lg border border-[#27272A] bg-[#09090B] p-0.5">
            <button
              type="button"
              onClick={() => setChartMode("stacked")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === "stacked"
                  ? "bg-[#18181B] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              <BarChart2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Barras</span>
            </button>
            <button
              type="button"
              onClick={() => setChartMode("line")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === "line"
                  ? "bg-[#18181B] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Tendência</span>
            </button>
          </div>

          {/* Janela Temporal */}
          <div className="inline-flex rounded-lg border border-[#27272A] bg-[#09090B] p-0.5">
            <button
              type="button"
              onClick={() => setRange("14d")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                range === "14d"
                  ? "bg-[#18181B] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              14d
            </button>
            <button
              type="button"
              onClick={() => setRange("30d")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                range === "30d"
                  ? "bg-[#18181B] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              30d
            </button>
          </div>
        </div>
      </div>

      {/* Faixa de Resumo e Seleção por Modelo (OpenRouter Rankings Strip) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#27272A] border-b border-[#27272A] bg-[#09090B]/50">
        {SERIES_ORDER.map((key) => {
          const cfg = AI_MODEL_CONFIG[key];
          const isOn = visibleSeries[key];
          const val = summaryStats.totals[key];
          const pct =
            summaryStats.grandTotal > 0 && isOn
              ? (val / summaryStats.grandTotal) * 100
              : 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => toggleSeries(key)}
              className={`flex flex-col gap-1 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                isOn ? "hover:bg-[#18181B]/60" : "opacity-40 hover:opacity-70"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FAFAFA]">
                  <ModelProviderIcon model={key} size={12} />
                  <span>{cfg.label}</span>
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#71717A]">
                  {isOn ? `${pct.toFixed(1).replace(".", ",")}%` : "oculto"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-sm font-semibold tabular-nums text-[#E4E4E7]">
                  {val.toLocaleString("pt-BR")}
                </span>
                <span
                  className="h-1 w-10 rounded-full"
                  style={{
                    backgroundColor: isOn ? cfg.accentHex : "#27272A",
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Área Gráfica SVG */}
      <div className="p-5">
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label="Gráfico de recomendações por modelo de IA"
          >
            {/* Linhas de grade horizontais */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padding.left}
                    y1={y}
                    x2={width - padding.right}
                    y2={y}
                    stroke="#27272A"
                    strokeWidth={1}
                    strokeDasharray={tick === 0 ? undefined : "3 3"}
                  />
                  <text
                    x={padding.left - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-[#71717A] text-[10px] font-mono tabular-nums"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Rótulos eixo X */}
            {filteredData.map((point, idx) => {
              const showLabel =
                filteredData.length <= 8 ||
                idx % 2 === 0 ||
                idx === filteredData.length - 1;
              if (!showLabel) return null;
              return (
                <text
                  key={point.day}
                  x={getX(idx)}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-[#71717A] text-[10px] font-mono tabular-nums"
                >
                  {point.day}
                </text>
              );
            })}

            {/* Modo Barras Empilhadas (estilo OpenRouter) */}
            {chartMode === "stacked" &&
              filteredData.map((point, idx) => {
                const cx = getX(idx);
                const isHovered = hoverIndex === idx;
                let cumulativeVal = 0;

                return (
                  <g key={point.day}>
                    {isHovered && (
                      <rect
                        x={cx - barWidth / 2 - 4}
                        y={padding.top}
                        width={barWidth + 8}
                        height={plotH}
                        rx={4}
                        fill="#18181B"
                      />
                    )}
                    {activeKeys.map((key, seriesIdx) => {
                      const val = point[key];
                      const bottomY = getY(cumulativeVal);
                      cumulativeVal += val;
                      const topY = getY(cumulativeVal);
                      const segH = Math.max(0, bottomY - topY);
                      const isTop = seriesIdx === activeKeys.length - 1;

                      return (
                        <rect
                          key={key}
                          x={cx - barWidth / 2}
                          y={topY}
                          width={barWidth}
                          height={Math.max(0, segH - 1)}
                          rx={isTop ? 2 : 0}
                          fill={AI_MODEL_CONFIG[key].accentHex}
                          fillOpacity={
                            hoverIndex === null || isHovered ? 0.88 : 0.45
                          }
                        />
                      );
                    })}
                  </g>
                );
              })}

            {/* Modo Linha / Tendência */}
            {chartMode === "line" && (
              <>
                {activeKeys.map((key) => (
                  <g key={key}>
                    <path
                      d={buildAreaPath(key)}
                      fill={AI_MODEL_CONFIG[key].accentHex}
                      fillOpacity={0.05}
                    />
                    <path
                      d={buildPath(key)}
                      fill="none"
                      stroke={AI_MODEL_CONFIG[key].accentHex}
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ))}

                {hoverIndex !== null && activePoint && (
                  <g>
                    <line
                      x1={getX(hoverIndex)}
                      y1={padding.top}
                      x2={getX(hoverIndex)}
                      y2={padding.top + plotH}
                      stroke="#3F3F46"
                      strokeWidth={1}
                    />
                    {activeKeys.map((key) => (
                      <circle
                        key={key}
                        cx={getX(hoverIndex)}
                        cy={getY(activePoint[key])}
                        r={4}
                        fill={AI_MODEL_CONFIG[key].accentHex}
                        stroke="#09090B"
                        strokeWidth={1.5}
                      />
                    ))}
                  </g>
                )}
              </>
            )}

            {/* Colunas invisíveis de interação */}
            {filteredData.map((point, idx) => {
              const colW =
                chartMode === "stacked"
                  ? plotW / Math.max(filteredData.length, 1)
                  : plotW / Math.max(filteredData.length - 1, 1);
              return (
                <rect
                  key={point.day}
                  x={getX(idx) - colW / 2}
                  y={padding.top}
                  width={colW}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setHoverIndex(idx)}
                  onMouseLeave={() => setHoverIndex(null)}
                />
              );
            })}
          </svg>

          {activePoint && hoverIndex !== null && (
            <div className="pointer-events-none absolute top-1 right-2 rounded-lg border border-[#27272A] bg-[#09090B]/95 px-3 py-2.5 backdrop-blur-sm min-w-[180px]">
              <div className="flex items-center justify-between gap-4 border-b border-[#27272A] pb-1.5 mb-1.5">
                <span className="font-mono text-[11px] font-medium text-[#FAFAFA]">
                  {activePoint.day}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#06B6D4]">
                  {activePointTotal} total
                </span>
              </div>
              <div className="space-y-1">
                {activeKeys.map((key) => {
                  const v = activePoint[key];
                  const share =
                    activePointTotal > 0 ? (v / activePointTotal) * 100 : 0;
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="flex items-center gap-1.5 text-[#D4D4D8]">
                        <ModelProviderIcon model={key} size={11} />
                        {AI_MODEL_CONFIG[key].label}
                      </span>
                      <span className="font-mono tabular-nums font-medium text-[#FAFAFA]">
                        {v}{" "}
                        <span className="text-[10px] text-[#71717A]">
                          ({share.toFixed(0)}%)
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
