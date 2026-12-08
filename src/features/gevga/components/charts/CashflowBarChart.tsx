import React, { useState } from "react";
import { MonthlyCashflowPoint } from "../../types";
import { formatCurrency } from "../../utils/format";

interface CashflowBarChartProps {
  data: MonthlyCashflowPoint[];
  height?: number;
}

export function CashflowBarChart({ data, height = 240 }: CashflowBarChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxVal = Math.max(1, ...data.flatMap((d) => [d.entradas, d.saidas]));
  // Round top tick up cleanly
  const ceilMax = Math.ceil(maxVal / 2000) * 2000 || 2000;
  const ticks = [0, ceilMax * 0.25, ceilMax * 0.5, ceilMax * 0.75, ceilMax];

  const svgWidth = 600;
  const svgHeight = height;
  const padLeft = 58;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 32;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;
  const groupW = plotW / Math.max(1, data.length);
  const barW = Math.min(22, groupW * 0.26);
  const barGap = 6;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-4 mb-3 text-xs text-slate-600">
        <div className="flex items-center gap-5">
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
            Entradas
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 inline-block" />
            Saídas
          </span>
        </div>
        {hoveredIndex !== null && data[hoveredIndex] && (
          <div className="text-xs font-mono tabular-nums text-slate-700 truncate">
            {data[hoveredIndex].month}:{" "}
            <span className="text-blue-700 font-medium">
              +{formatCurrency(data[hoveredIndex].entradas)}
            </span>{" "}
            · <span className="text-slate-600">-{formatCurrency(data[hoveredIndex].saidas)}</span>
          </div>
        )}
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Gráfico de entradas e saídas mensais"
        >
          {ticks.map((t, i) => {
            const y = padTop + plotH - (t / ceilMax) * plotH;
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={i === 0 ? undefined : "3 3"}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {t >= 1000 ? `${(t / 1000).toFixed(0)}k` : `${t}`}
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const centerX = padLeft + groupW * idx + groupW / 2;
            const inH = (d.entradas / ceilMax) * plotH;
            const outH = (d.saidas / ceilMax) * plotH;
            const inX = centerX - barW - barGap / 2;
            const outX = centerX + barGap / 2;
            const inY = padTop + plotH - inH;
            const outY = padTop + plotH - outH;
            const isActive = hoveredIndex === idx;

            return (
              <g
                key={d.month}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => setHoveredIndex(isActive ? null : idx)}
                className="cursor-pointer"
              >
                <rect
                  x={padLeft + groupW * idx + 4}
                  y={padTop}
                  width={groupW - 8}
                  height={plotH}
                  rx={6}
                  fill={isActive ? "rgba(37, 99, 235, 0.04)" : "transparent"}
                />
                <rect
                  x={inX}
                  y={inY}
                  width={barW}
                  height={Math.max(2, inH)}
                  rx={4}
                  fill={isActive ? "#1D4ED8" : "#2563EB"}
                />
                <rect
                  x={outX}
                  y={outY}
                  width={barW}
                  height={Math.max(2, outH)}
                  rx={4}
                  fill={isActive ? "#94A3B8" : "#CBD5E1"}
                />
                <text
                  x={centerX}
                  y={svgHeight - 10}
                  textAnchor="middle"
                  className={`text-[11px] font-medium ${
                    isActive ? "fill-blue-700" : "fill-slate-500"
                  }`}
                >
                  {d.month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
