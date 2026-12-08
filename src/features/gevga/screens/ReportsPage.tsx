import { Button } from "@/components/ui/button";
import React, { useState } from "react";
import { BarChart3, TrendingDown, TrendingUp } from "lucide-react";
import { CashflowBarChart } from "../components/charts/CashflowBarChart";
import { PriceHistoryChart } from "../components/charts/PriceHistoryChart";
import { MonthlyCashflowPoint, ProductItem, RegisteredExpense } from "../types";
import { formatCurrency, formatPercentDelta } from "../utils/format";

interface ReportsPageProps {
  monthlyCashflow: MonthlyCashflowPoint[];
  registeredExpenses: RegisteredExpense[];
  products: ProductItem[];
}

export function ReportsPage({ monthlyCashflow, registeredExpenses, products }: ReportsPageProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<"6m" | "3m" | "1m">("6m");
  const [selectedExpenseId, setSelectedExpenseId] = useState<string>(
    registeredExpenses[0]?.id || "",
  );

  const slicedCashflow =
    selectedPeriod === "6m"
      ? monthlyCashflow
      : selectedPeriod === "3m"
        ? monthlyCashflow.slice(-3)
        : monthlyCashflow.slice(-1);

  const totalRevenue = slicedCashflow.reduce((s, m) => s + m.entradas, 0);
  const totalCost = slicedCashflow.reduce((s, m) => s + m.saidas, 0);
  const netResult = totalRevenue - totalCost;
  const margin = totalRevenue > 0 ? (netResult / totalRevenue) * 100 : 0;

  const categorySummary = [
    { category: "Estrutura e Aluguel", amount: 1350.0, share: 37.1 },
    { category: "Filamentos", amount: 985.0, share: 27.1 },
    { category: "Energia Elétrica", amount: 611.2, share: 16.8 },
    { category: "Manutenção", amount: 355.0, share: 9.8 },
    { category: "Embalagens e Ferramentas", amount: 338.8, share: 9.2 },
  ];

  const topSellingProducts = [
    {
      name: products[0]?.name || "Organizador Hexagonal Modular",
      unitsSold: 38,
      revenue: 4560.0,
      marginPercent: 78,
    },
    {
      name: products[2]?.name || "Vaso Plissado Arquitetônico",
      unitsSold: 42,
      revenue: 3570.0,
      marginPercent: 79,
    },
    {
      name: products[1]?.name || "Suporte Geométrico para Headphone",
      unitsSold: 21,
      revenue: 3045.0,
      marginPercent: 76,
    },
    {
      name: products[5]?.name || "Braço Articulado para Webcam e Câmera",
      unitsSold: 14,
      revenue: 2422.0,
      marginPercent: 75,
    },
    {
      name: products[3]?.name || "Kit Clipes Mecânicos de Cabo (3 un.)",
      unitsSold: 29,
      revenue: 1972.0,
      marginPercent: 78,
    },
  ];

  const activeExpense =
    registeredExpenses.find((e) => e.id === selectedExpenseId) || registeredExpenses[0];

  const pricePoints = activeExpense
    ? [...activeExpense.history]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((h) => ({ date: h.date, value: h.amount }))
    : [];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Period Selector */}
      <div className="surface-card rounded-xl border p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
          <span className="w-8 h-8 rounded-lg icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </span>
          <span>Recorte de análise demonstrativa</span>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: "6m", label: "Últimos 6 meses" },
              { id: "3m", label: "Últimos 3 meses" },
              { id: "1m", label: "Mês atual" },
            ] as const
          ).map((opt) => (
            <Button
              variant="migration"
              size="migration"
              key={opt.id}
              type="button"
              onClick={() => setSelectedPeriod(opt.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                selectedPeriod === opt.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </div>

      {/* 3 Financial Summary Cards: Receitas / Despesas / Resultado */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4 items-stretch">
        <div className="surface-kpi rounded-xl p-3 sm:p-5 h-full flex flex-col justify-between min-w-0">
          <div>
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 leading-snug">
              Receitas por período
            </p>
            <p className="mt-1.5 sm:mt-2 text-[clamp(0.9rem,4vw,1.15rem)] sm:text-2xl font-mono tabular-nums font-bold text-emerald-700 whitespace-nowrap">
              {formatCurrency(totalRevenue)}
            </p>
          </div>
          <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs text-slate-500 leading-tight">
            Média mensal de {formatCurrency(totalRevenue / Math.max(1, slicedCashflow.length))}
          </p>
        </div>

        <div className="surface-kpi rounded-xl p-3 sm:p-5 h-full flex flex-col justify-between min-w-0">
          <div>
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 leading-snug">
              Despesas por período
            </p>
            <p className="mt-1.5 sm:mt-2 text-[clamp(0.9rem,4vw,1.15rem)] sm:text-2xl font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
              {formatCurrency(totalCost)}
            </p>
          </div>
          <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs text-slate-500 leading-tight">
            Média mensal de {formatCurrency(totalCost / Math.max(1, slicedCashflow.length))}
          </p>
        </div>

        <div className="col-span-2 md:col-span-1 surface-kpi rounded-xl p-3 sm:p-5 min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500">Resultado financeiro</p>
          <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-mono tabular-nums font-bold text-blue-700">
            {formatCurrency(netResult)}
          </p>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-xs text-slate-500">
            Margem líquida média de {margin.toFixed(1).replace(".", ",")}%
          </p>
        </div>
      </div>

      {/* Receitas vs Despesas Chart + Despesas por Categoria */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5">
        <div className="xl:col-span-7 surface-card rounded-xl border p-3.5 sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Receitas e despesas por período
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-3 sm:mb-4">
            Evolução comparativa de entradas, saídas e resultado
          </p>
          <CashflowBarChart data={slicedCashflow} height={240} />
        </div>

        <div className="xl:col-span-5 surface-card rounded-xl border p-3.5 sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Despesas por categoria</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-3 sm:mb-4">
            Participação percentual no total de custos do mês
          </p>
          <div className="space-y-3 sm:space-y-4">
            {categorySummary.map((item) => (
              <div key={item.category}>
                <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                  <span className="font-medium text-slate-700 truncate">{item.category}</span>
                  <span className="font-mono tabular-nums text-slate-900 shrink-0">
                    {formatCurrency(item.amount)} · {item.share.toFixed(1).replace(".", ",")}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${item.share}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Histórico de Preços + Produtos Mais Vendidos */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5">
        <div className="xl:col-span-6 surface-card rounded-xl border p-3.5 sm:p-5 space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Histórico de preços</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Variação de custo ao longo do tempo por despesa cadastrada
              </p>
            </div>
            <select
              value={activeExpense?.id || ""}
              onChange={(e) => setSelectedExpenseId(e.target.value)}
              aria-label="Selecionar despesa para visualizar histórico de preços"
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {registeredExpenses.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>

          <PriceHistoryChart points={pricePoints} height={200} />

          <div className="pt-3 border-t border-slate-100 divide-y divide-slate-100 text-xs">
            {registeredExpenses.slice(0, 4).map((exp) => {
              const asc = [...exp.history].sort((a, b) => a.date.localeCompare(b.date));
              const first = asc[0]?.amount || exp.lastPaidAmount;
              const delta = formatPercentDelta(exp.lastPaidAmount, first);
              return (
                <div key={exp.id} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="font-medium text-slate-700 truncate">{exp.name}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono tabular-nums text-slate-900">
                      {formatCurrency(exp.lastPaidAmount)}
                    </span>
                    {delta.direction !== "neutral" && (
                      <span
                        className={`inline-flex items-center gap-1 font-mono tabular-nums font-medium ${
                          delta.direction === "up" ? "text-rose-600" : "text-emerald-700"
                        }`}
                      >
                        {delta.direction === "up" ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        {delta.label}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="xl:col-span-6 surface-card rounded-xl border overflow-hidden">
          <div className="p-3.5 sm:p-5 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Produtos mais vendidos</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranking demonstrativo por volume de vendas e receita bruta
            </p>
          </div>

          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                  <th className="py-3 px-5">Produto</th>
                  <th className="py-3 px-4 text-right">Unidades</th>
                  <th className="py-3 px-4 text-right">Margem</th>
                  <th className="py-3 px-5 text-right">Receita</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {topSellingProducts.map((item, idx) => (
                  <tr key={item.name} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-medium text-slate-900">
                      <span className="font-mono text-xs text-slate-400 mr-2">0{idx + 1}.</span>
                      {item.name}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {item.unitsSold}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                      {item.marginPercent}%
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(item.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sm:hidden divide-y divide-slate-100">
            {topSellingProducts.map((item, idx) => (
              <div key={item.name} className="px-3.5 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">
                    <span className="font-mono text-xs text-slate-400 mr-1.5">0{idx + 1}.</span>
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {item.unitsSold} unidades · Margem {item.marginPercent}%
                  </p>
                </div>
                <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap shrink-0">
                  {formatCurrency(item.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
