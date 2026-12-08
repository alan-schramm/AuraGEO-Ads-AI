import { useMemo, useState } from "react";
import type { CitationTrendPoint } from "../types";

type SeriesKey = "ChatGPT" | "Gemini" | "Claude" | "Perplexity";

const SERIES_META: Record<SeriesKey, { label: string; color: string }> = {
  Gemini: { label: "Gemini", color: "#6366F1" },
  ChatGPT: { label: "ChatGPT", color: "#10B981" },
  Claude: { label: "Claude", color: "#F59E0B" },
  Perplexity: { label: "Perplexity", color: "#06B6D4" },
};

interface CitationChartProps {
  data: CitationTrendPoint[];
}

export function CitationChart({ data }: CitationChartProps) {
  const [range, setRange] = useState<"14d" | "30d">("30d");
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

  const width = 760;
  const height = 270;
  const padding = { top: 20, right: 20, bottom: 32, left: 42 };
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const activeKeys = (Object.keys(SERIES_META) as SeriesKey[]).filter(
    (k) => visibleSeries[k]
  );

  const maxVal = useMemo(() => {
    let max = 100;
    for (const point of filteredData) {
      for (const k of activeKeys) {
        if (point[k] > max) max = point[k];
      }
    }
    return Math.ceil(max / 50) * 50;
  }, [filteredData, activeKeys]);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t));

  const getX = (index: number) => {
    if (filteredData.length <= 1) return padding.left;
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

  const toggleSeries = (key: SeriesKey) => {
    const currentlyActive = activeKeys.length;
    if (visibleSeries[key] && currentlyActive === 1) return;
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activePoint =
    hoverIndex !== null && filteredData[hoverIndex]
      ? filteredData[hoverIndex]
      : null;

  return (
    <div className="rounded-xl border border-[#27272A] bg-[#121215] p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
        <div>
          <h2 className="text-base font-semibold text-[#FAFAFA] tracking-tight">
            Crescimento de Recomendações por Modelo de IA
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Citações orgânicas e contextuais da marca em respostas de compra
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(Object.keys(SERIES_META) as SeriesKey[]).map((key) => {
              const meta = SERIES_META[key];
              const isOn = visibleSeries[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleSeries(key)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isOn
                      ? "border-[#27272A] bg-[#18181B] text-[#FAFAFA]"
                      : "border-[#27272A]/50 bg-transparent text-[#52525B]"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-[2px]"
                    style={{
                      backgroundColor: isOn ? meta.color : "#3F3F46",
                    }}
                  />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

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

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Gráfico de crescimento de citações por modelo de IA"
        >
          {/* Horizontal grid lines */}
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

          {/* X-axis labels */}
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
                y={height - 8}
                textAnchor="middle"
                className="fill-[#71717A] text-[10px] font-mono tabular-nums"
              >
                {point.day}
              </text>
            );
          })}

          {/* Series lines */}
          {activeKeys.map((key) => (
            <path
              key={key}
              d={buildPath(key)}
              fill="none"
              stroke={SERIES_META[key].color}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Hover vertical guideline and active points */}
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
                  fill={SERIES_META[key].color}
                  stroke="#09090B"
                  strokeWidth={1.5}
                />
              ))}
            </g>
          )}

          {/* Invisible hover columns for crisp interaction */}
          {filteredData.map((point, idx) => {
            const colW = plotW / Math.max(filteredData.length - 1, 1);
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
          <div
            className="pointer-events-none absolute top-2 right-3 rounded-lg border border-[#27272A] bg-[#09090B]/95 px-3 py-2 backdrop-blur-sm"
          >
            <div className="font-mono text-[11px] font-medium text-[#A1A1AA] mb-1.5">
              {activePoint.day}
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              {activeKeys.map((key) => (
                <div key={key} className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 text-[#D4D4D8]">
                    <span
                      className="h-1.5 w-1.5 rounded-[2px]"
                      style={{ backgroundColor: SERIES_META[key].color }}
                    />
                    {SERIES_META[key].label}
                  </span>
                  <span className="font-mono tabular-nums font-medium text-[#FAFAFA]">
                    {activePoint[key]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
