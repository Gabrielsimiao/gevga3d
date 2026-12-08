import React, { useState } from "react";
import { formatCurrency, formatDateBR } from "../../utils/format";

export interface PricePoint {
  date: string;
  value: number;
  label?: string;
}

interface PriceHistoryChartProps {
  points: PricePoint[];
  height?: number;
}

export function PriceHistoryChart({ points, height = 190 }: PriceHistoryChartProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(
    points.length > 0 ? points.length - 1 : null,
  );

  if (points.length === 0) {
    return (
      <div className="h-40 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
        Nenhum registro histórico disponível para exibição no gráfico.
      </div>
    );
  }

  // Chronological ascending order for chart
  const ordered = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const values = ordered.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = Math.max(10, rawMax - rawMin);
  const minY = Math.max(0, Math.floor((rawMin - spread * 0.2) / 10) * 10);
  const maxY = Math.ceil((rawMax + spread * 0.2) / 10) * 10;
  const rangeY = Math.max(1, maxY - minY);

  const svgW = 540;
  const svgH = height;
  const padL = 56;
  const padR = 20;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const coords = ordered.map((pt, i) => {
    const x = ordered.length === 1 ? padL + plotW / 2 : padL + (i / (ordered.length - 1)) * plotW;
    const y = padT + plotH - ((pt.value - minY) / rangeY) * plotH;
    return { x, y, pt };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const firstCoord = coords[0];
  const lastCoord = coords.at(-1);
  const areaPath =
    coords.length > 1 && firstCoord && lastCoord
      ? `${linePath} L ${lastCoord.x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${firstCoord.x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : "";

  const activeCoord =
    activeIdx !== null && coords[activeIdx] ? coords[activeIdx] : coords[coords.length - 1];

  return (
    <div className="w-full">
      {activeCoord && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
          <span className="text-slate-500">
            Registro em{" "}
            <strong className="text-slate-700 font-medium">
              {formatDateBR(activeCoord.pt.date)}
            </strong>
          </span>
          <span className="font-mono tabular-nums font-semibold text-blue-700">
            {formatCurrency(activeCoord.pt.value)}
          </span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto select-none"
        role="img"
        aria-label="Gráfico de evolução de preços"
      >
        <defs>
          <linearGradient id="priceAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((ratio, idx) => {
          const val = minY + rangeY * ratio;
          const y = padT + plotH - ratio * plotH;
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={svgW - padR}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray={idx === 0 ? undefined : "3 3"}
                strokeWidth={1}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                R${Math.round(val)}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#priceAreaGrad)" />}
        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#2563EB"
            strokeWidth={2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map((c, idx) => {
          const isSelected = activeIdx === idx;
          return (
            <g
              key={c.pt.date + idx}
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
              className="cursor-pointer"
            >
              <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
              <circle
                cx={c.x}
                cy={c.y}
                r={isSelected ? 5 : 3.5}
                fill={isSelected ? "#1D4ED8" : "#FFFFFF"}
                stroke="#2563EB"
                strokeWidth={2}
              />
              <text
                x={c.x}
                y={svgH - 8}
                textAnchor="middle"
                className={`text-[10px] font-mono ${
                  isSelected ? "fill-blue-700 font-semibold" : "fill-slate-400"
                }`}
              >
                {formatDateBR(c.pt.date).slice(0, 5)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
