import { Button } from "@/components/ui/button";
import React, { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, TrendingUp, Wallet } from "lucide-react";
import { KpiCard } from "../components/ui/KpiCard";
import { CashflowBarChart } from "../components/charts/CashflowBarChart";
import { getCategoryColor } from "../components/finance/CategoryManagerModal";
import {
  CategoryItem,
  ExpenseEntry,
  IncomeEntry,
  MonthlyCashflowPoint,
  PageId,
  PeriodFilter,
} from "../types";
import { formatCurrency, formatDateBR } from "../utils/format";
import { dashboardTotals } from '../utils/cashflow';
import { matchesPeriod, monthKey } from '../utils/financial-analysis';

interface FinanceOverviewPageProps {
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  monthlyCashflow: MonthlyCashflowPoint[];
  now: Date;
  incomeCategories?: CategoryItem[];
  expenseCategories?: CategoryItem[];
  onNavigate: (page: PageId) => void;
}

const PERIOD_LABELS: { id: PeriodFilter; label: string }[] = [
  { id: "este-mes", label: "Este mês" },
  { id: "mes-anterior", label: "Mês anterior" },
  { id: "ultimos-3-meses", label: "Últimos 3 meses" },
  { id: "personalizado", label: "Personalizado" },
];

export function FinanceOverviewPage({
  incomes,
  expenses,
  monthlyCashflow,
  now,
  incomeCategories = [],
  expenseCategories: configuredExpenseCategories = [],
  onNavigate,
}: FinanceOverviewPageProps) {
  const [period, setPeriod] = useState<PeriodFilter>("este-mes");
  const [customStart, setCustomStart] = useState(`${monthKey(now)}-01`);
  const [customEnd, setCustomEnd] = useState(now.toISOString().slice(0, 10));

  const { filteredIncomes, filteredExpenses } = useMemo(() => {
    const matchPeriod = (date: string) => {
      return matchesPeriod(date, period, now, customStart, customEnd);
    };
    return {
      filteredIncomes: incomes.filter((i) => i.isPaid && matchPeriod(i.paidDate || i.date)),
      filteredExpenses: expenses.filter((e) => e.isPaid && matchPeriod(e.paidDate || e.date)),
    };
  }, [incomes, expenses, period, customStart, customEnd, now]);

  const totalIn = filteredIncomes.reduce((sum, i) => sum + i.amount, 0);
  const totalOut = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const periodResult = totalIn - totalOut;
  const totalBalance = useMemo(() => dashboardTotals(incomes, expenses, now).currentBalance, [incomes, expenses, now]);

  // Expense breakdown by category
  const expenseCategories = useMemo(() => {
    const map = new Map<string, number>();
    filteredExpenses.forEach((e) => {
      map.set(e.category, (map.get(e.category) || 0) + e.amount);
    });
    const list = Array.from(map.entries())
      .map(([category, total]) => ({
        category,
        total,
        percent: totalOut > 0 ? (total / totalOut) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);
    return list;
  }, [filteredExpenses, totalOut]);

  const combinedMovements = useMemo(() => {
    return [
      ...filteredIncomes.map((i) => ({
        id: i.id,
        type: "entrada" as const,
        description: i.description,
        category: i.category,
        method: i.paymentMethod,
        date: i.paidDate || i.date,
        amount: i.amount,
      })),
      ...filteredExpenses.map((e) => ({
        id: e.id,
        type: "saida" as const,
        description: e.description,
        category: e.category,
        method: e.paymentMethod,
        date: e.paidDate || e.date,
        amount: e.amount,
      })),
    ].sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredIncomes, filteredExpenses]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Period Filters */}
      <div className="surface-card rounded-xl border p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5">
          {PERIOD_LABELS.map((item) => {
            const active = period === item.id;
            return (
              <Button
                variant="migration"
                size="migration"
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                className={`min-h-[38px] sm:min-h-[40px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-blue-600 text-white"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Button>
            );
          })}
        </div>

        {period === "personalizado" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:w-auto">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span>De</span>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="min-h-[40px] w-full sm:w-auto px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-mono text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span>Até</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="min-h-[40px] w-full sm:w-auto px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-mono text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>
          </div>
        )}
      </div>

      {/* 4 Financial KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4 items-stretch">
        <KpiCard
          label="Saldo em caixa"
          value={formatCurrency(totalBalance)}
          icon={Wallet}
          iconColorClass="text-blue-600 bg-blue-50"
          compactMobile
        />
        <KpiCard
          label="Total de entradas"
          value={formatCurrency(totalIn)}
          icon={ArrowUpRight}
          variationText={`${filteredIncomes.length} lançamentos no período`}
          variationTone="positive"
          iconColorClass="text-emerald-700 bg-emerald-50"
          compactMobile
          onClick={() => onNavigate("financeiro-entradas")}
        />
        <KpiCard
          label="Total de saídas"
          value={formatCurrency(totalOut)}
          icon={ArrowDownLeft}
          variationText={`${filteredExpenses.length} pagamentos no período`}
          variationTone="neutral"
          iconColorClass="text-rose-600 bg-rose-50"
          compactMobile
          onClick={() => onNavigate("financeiro-saidas")}
        />
        <KpiCard
          label="Resultado do período"
          value={formatCurrency(periodResult)}
          icon={TrendingUp}
          variationText={periodResult >= 0 ? "Superávit no período" : "Déficit no período"}
          variationTone={periodResult >= 0 ? "positive" : "negative"}
          iconColorClass="text-blue-600 bg-blue-50"
          compactMobile
        />
      </div>

      {/* Chart + Category Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-5">
        <div className="xl:col-span-2 surface-card rounded-xl border p-3.5 sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Movimentações financeiras</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-3 sm:mb-4">
            Comparativo mensal entre entradas e saídas
          </p>
          <CashflowBarChart data={monthlyCashflow} />
        </div>

        <div className="surface-card rounded-xl border p-3.5 sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Despesas por categoria</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-3 sm:mb-4">
            Distribuição dos gastos no período filtrado
          </p>

          {expenseCategories.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Nenhuma saída registrada neste período.
            </p>
          ) : (
            <div className="space-y-4">
              {expenseCategories.map((cat) => {
                const color = getCategoryColor(cat.category, configuredExpenseCategories);
                return (
                  <div key={cat.category}>
                    <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                      <span className="font-medium text-slate-700 truncate inline-flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{cat.category}</span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 shrink-0">
                        {formatCurrency(cat.total)}{" "}
                        <span className="text-slate-400">({cat.percent.toFixed(0)}%)</span>
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(4, cat.percent)}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Movements Table (Desktop) & Cards (Mobile) */}
      <div className="surface-card rounded-xl border overflow-hidden">
        <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Histórico de movimentações</h2>
            <p className="text-xs text-slate-500 mt-0.5">Entradas e saídas ordenadas por data</p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {combinedMovements.length} registros
          </span>
        </div>

        {combinedMovements.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Nenhuma movimentação encontrada para o período selecionado.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                    <th className="py-3 px-5">Data</th>
                    <th className="py-3 px-5">Descrição</th>
                    <th className="py-3 px-5">Categoria</th>
                    <th className="py-3 px-5">Forma</th>
                    <th className="py-3 px-5 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {combinedMovements.map((mov) => (
                    <tr key={mov.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        {formatDateBR(mov.date)}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-slate-800">{mov.description}</td>
                      <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: getCategoryColor(
                                mov.category,
                                mov.type === "entrada"
                                  ? incomeCategories
                                  : configuredExpenseCategories,
                              ),
                            }}
                            aria-hidden="true"
                          />
                          <span>{mov.category}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap">
                        {mov.method}
                      </td>
                      <td
                        className={`py-3.5 px-5 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          mov.type === "entrada" ? "text-emerald-700" : "text-slate-900"
                        }`}
                      >
                        {mov.type === "entrada" ? "+" : "-"}
                        {formatCurrency(mov.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100">
              {combinedMovements.map((mov) => (
                <div key={mov.id} className="px-3.5 py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 leading-snug">
                      {mov.description}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {mov.category} · {mov.method} · {formatDateBR(mov.date)}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-mono tabular-nums font-semibold whitespace-nowrap shrink-0 ${
                      mov.type === "entrada" ? "text-emerald-700" : "text-slate-900"
                    }`}
                  >
                    {mov.type === "entrada" ? "+" : "-"}
                    {formatCurrency(mov.amount)}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
