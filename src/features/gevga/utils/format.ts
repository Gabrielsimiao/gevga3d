export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDateBR(isoDate: string): string {
  if (!isoDate) return "—";
  const parts = /^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/.exec(isoDate);
  if (!parts) return isoDate;
  return `${parts[3]}/${parts[2]}/${parts[1]}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    return `${(grams / 1000).toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    })} kg`;
  }
  return `${grams.toLocaleString("pt-BR")} g`;
}

export function formatPercentDelta(
  current: number,
  previous: number,
): {
  label: string;
  direction: "up" | "down" | "neutral";
} {
  if (!previous || previous === 0) {
    return { label: "—", direction: "neutral" };
  }
  const diff = ((current - previous) / previous) * 100;
  if (Math.abs(diff) < 0.05) {
    return { label: "0,0%", direction: "neutral" };
  }
  const sign = diff > 0 ? "+" : "";
  return {
    label: `${sign}${diff.toFixed(1).replace(".", ",")}%`,
    direction: diff > 0 ? "up" : "down",
  };
}
