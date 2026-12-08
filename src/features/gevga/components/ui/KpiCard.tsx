import React from "react";
import { LucideIcon, TrendingDown, TrendingUp } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  variationText?: string;
  variationTone?: "positive" | "negative" | "neutral";
  iconColorClass?: string;
  onClick?: () => void;
  compactMobile?: boolean;
  className?: string;
}

function resolvePedestalClass(iconColorClass: string): string {
  if (iconColorClass.includes("emerald")) return "icon-pedestal icon-pedestal-emerald";
  if (iconColorClass.includes("rose")) return "icon-pedestal icon-pedestal-rose";
  if (iconColorClass.includes("amber")) return "icon-pedestal icon-pedestal-amber";
  if (iconColorClass.includes("slate")) return "icon-pedestal icon-pedestal-slate";
  return "icon-pedestal icon-pedestal-blue";
}

export function KpiCard({
  label,
  value,
  icon: Icon,
  variationText,
  variationTone = "neutral",
  iconColorClass = "text-blue-600 bg-blue-50",
  onClick,
  compactMobile = false,
  className = "",
}: KpiCardProps) {
  const toneColor =
    variationTone === "positive"
      ? "text-emerald-700"
      : variationTone === "negative"
        ? "text-rose-600"
        : "text-slate-500";

  const pedestalClass = resolvePedestalClass(iconColorClass);
  const Wrapper = onClick ? "button" : "div";

  if (compactMobile) {
    return (
      <Wrapper
        type={onClick ? "button" : undefined}
        onClick={onClick}
        className={`w-full min-w-0 h-full flex flex-col justify-between text-left rounded-xl p-3 sm:p-5 surface-kpi ${
          onClick
            ? "surface-kpi-interactive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
            : ""
        } ${className}`}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-1.5 gap-y-1.5 sm:gap-x-3 sm:gap-y-2">
          <p className="text-[11px] leading-snug font-medium text-slate-500 line-clamp-2 sm:line-clamp-none sm:text-[13px] sm:truncate">
            {label}
          </p>
          <div
            className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 sm:row-span-2 ${pedestalClass}`}
          >
            <Icon className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
          <p className="col-span-2 sm:col-span-1 text-[clamp(0.85rem,3.8vw,1rem)] sm:text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight leading-tight whitespace-nowrap">
            {value}
          </p>
        </div>

        {variationText && (
          <div
            className={`mt-2 sm:mt-3 flex items-start sm:items-center gap-1 sm:gap-1.5 text-[11px] leading-tight sm:text-xs font-medium ${toneColor}`}
          >
            {variationTone === "positive" && (
              <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 mt-0.5 sm:mt-0" />
            )}
            {variationTone === "negative" && (
              <TrendingDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 mt-0.5 sm:mt-0" />
            )}
            <span className="min-w-0 sm:truncate">{variationText}</span>
          </div>
        )}
      </Wrapper>
    );
  }

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`w-full min-w-0 text-left rounded-xl p-4 sm:p-5 surface-kpi ${
        onClick
          ? "surface-kpi-interactive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
          : ""
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-slate-500 truncate">{label}</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
            {value}
          </p>
        </div>
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${pedestalClass}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {variationText && (
        <div className={`mt-3 flex items-center gap-1.5 text-xs font-medium ${toneColor}`}>
          {variationTone === "positive" && <TrendingUp className="w-3.5 h-3.5 shrink-0" />}
          {variationTone === "negative" && <TrendingDown className="w-3.5 h-3.5 shrink-0" />}
          <span className="truncate">{variationText}</span>
        </div>
      )}
    </Wrapper>
  );
}
