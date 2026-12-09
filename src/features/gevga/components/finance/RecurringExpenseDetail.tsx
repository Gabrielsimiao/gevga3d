import { optionalField } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useMemo, useState } from "react";
import {
  Archive,
  ArrowLeft,
  Check,
  CreditCard,
  Edit3,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { ActiveStatusLabel } from "../ui/StatusText";
import { PriceHistoryChart } from "../charts/PriceHistoryChart";
import { ExpenseEntry, RegisteredExpense } from "../../types";
import { formatCurrency, formatDateBR, formatPercentDelta } from "../../utils/format";
import { matchesPeriod, monthKey } from '../../utils/financial-analysis';

interface RecurringExpenseDetailProps {
  expense: RegisteredExpense;
  linkedExpenses: ExpenseEntry[];
  onBack: () => void;
  onOpenRegisterPayment: (expense: RegisteredExpense) => void;
  onEdit: (expense: RegisteredExpense) => void;
  onToggleArchive: (expenseId: string) => void;
  onUpdateReferenceAmount: (expenseId: string, nextAmount: number) => void;
}

export function RecurringExpenseDetail({
  expense,
  linkedExpenses,
  onBack,
  onOpenRegisterPayment,
  onEdit,
  onToggleArchive,
  onUpdateReferenceAmount,
}: RecurringExpenseDetailProps) {
  const [periodFilter, setPeriodFilter] = useState<"todos" | "3m" | "mes">("todos");
  const [now] = useState(() => new Date());
  const [selectedMonth, setSelectedMonth] = useState<string>(monthKey(now));
  const [editingRef, setEditingRef] = useState(false);
  const [refInput, setRefInput] = useState(String(expense.referenceAmount));

  // Merge preserved history from template + any live ExpenseEntry linked to this recurring expense without duplicates
  const allPayments = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        date: string;
        amount: number;
        supplier: string;
        paymentMethod: string;
        notes?: string;
      }
    >();

    expense.history.forEach((h) => {
      map.set(h.id, {
        id: h.id,
        date: h.date,
        amount: h.amount,
        supplier: h.supplier || expense.supplier,
        paymentMethod: h.paymentMethod,
        ...optionalField("notes", h.notes),
      });
    });

    linkedExpenses.forEach((e) => {
      if (!map.has(e.id)) {
        map.set(e.id, {
          id: e.id,
          date: e.date,
          amount: e.amount,
          supplier: e.supplier || expense.supplier,
          paymentMethod: e.paymentMethod,
          ...optionalField("notes", e.notes),
        });
      }
    });

    return Array.from(map.values());
  }, [expense, linkedExpenses]);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    allPayments.forEach((p) => months.add(p.date.slice(0, 7)));
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [allPayments]);

  const filteredPayments = useMemo(() => {
    return allPayments.filter((p) => {
      if (periodFilter === "3m") return matchesPeriod(p.date, 'ultimos-3-meses', now);
      if (periodFilter === "mes") return p.date.startsWith(selectedMonth);
      return true;
    });
  }, [allPayments, periodFilter, selectedMonth, now]);

  const sortedDesc = useMemo(
    () => [...filteredPayments].sort((a, b) => b.date.localeCompare(a.date)),
    [filteredPayments],
  );

  const sortedAscAll = useMemo(
    () => [...allPayments].sort((a, b) => a.date.localeCompare(b.date)),
    [allPayments],
  );

  const sortedAscChart = useMemo(
    () => [...filteredPayments].sort((a, b) => a.date.localeCompare(b.date)),
    [filteredPayments],
  );

  const latestPayment = sortedAscAll[sortedAscAll.length - 1];
  const previousPayment =
    sortedAscAll.length > 1 ? sortedAscAll[sortedAscAll.length - 2] : undefined;

  const diffReais =
    latestPayment && previousPayment ? latestPayment.amount - previousPayment.amount : 0;
  const diffPercent =
    latestPayment && previousPayment
      ? formatPercentDelta(latestPayment.amount, previousPayment.amount)
      : { label: "—", direction: "neutral" as const };

  const handleSaveRef = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(refInput.replace(",", "."));
    if (!isNaN(val) && val >= 0) {
      onUpdateReferenceAmount(expense.id, val);
    }
    setEditingRef(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="surface-card rounded-xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 min-h-[32px] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar para Saídas</span>
          </Button>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-xl font-semibold text-slate-900">{expense.name}</h2>
            <ActiveStatusLabel status={expense.status} />
          </div>

          <p className="text-xs text-slate-500">
            {expense.category} · Fornecedor: {expense.supplier} · Frequência: {expense.frequency}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => onOpenRegisterPayment(expense)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>Registrar pagamento</span>
          </Button>

          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => onEdit(expense)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Editar</span>
          </Button>

          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => onToggleArchive(expense.id)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {expense.status === "Arquivada" ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reativar</span>
              </>
            ) : (
              <>
                <Archive className="w-3.5 h-3.5" />
                <span>Arquivar</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="surface-kpi rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Valor de referência</p>
            {!editingRef && (
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => {
                  setRefInput(String(expense.referenceAmount));
                  setEditingRef(true);
                }}
                className="text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Atualizar
              </Button>
            )}
          </div>

          {editingRef ? (
            <form onSubmit={handleSaveRef} className="mt-2 flex items-center gap-1.5">
              <input
                type="number"
                step="0.01"
                min="0"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <Button
                variant="migration"
                size="migration"
                type="submit"
                aria-label="Salvar valor de referência"
                className="min-h-[38px] min-w-[38px] rounded-lg bg-blue-600 text-white flex items-center justify-center cursor-pointer"
              >
                <Check className="w-4 h-4" />
              </Button>
            </form>
          ) : (
            <p className="mt-2 text-2xl font-mono tabular-nums font-semibold text-slate-900">
              {formatCurrency(expense.referenceAmount)}
            </p>
          )}
          <p className="mt-1.5 text-xs text-slate-400">Base prevista para novos meses</p>
        </div>

        <div className="surface-kpi rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Último valor pago</p>
          <p className="mt-2 text-2xl font-mono tabular-nums font-bold text-slate-900">
            {latestPayment ? formatCurrency(latestPayment.amount) : "—"}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {latestPayment
              ? `Pago em ${formatDateBR(latestPayment.date)}`
              : "Sem pagamentos registrados"}
          </p>
        </div>

        <div className="surface-kpi rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Pagamento anterior</p>
          <p className="mt-2 text-2xl font-mono tabular-nums font-bold text-slate-700">
            {previousPayment ? formatCurrency(previousPayment.amount) : "—"}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {previousPayment
              ? `Em ${formatDateBR(previousPayment.date)}`
              : "Primeiro registro da série"}
          </p>
        </div>

        <div className="surface-kpi rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Variação vs. anterior</p>
          {previousPayment ? (
            <>
              <p
                className={`mt-2 text-2xl font-mono tabular-nums font-semibold flex items-center gap-1.5 ${
                  diffReais > 0
                    ? "text-rose-600"
                    : diffReais < 0
                      ? "text-emerald-700"
                      : "text-slate-700"
                }`}
              >
                {diffReais > 0 ? (
                  <TrendingUp className="w-5 h-5 shrink-0" />
                ) : diffReais < 0 ? (
                  <TrendingDown className="w-5 h-5 shrink-0" />
                ) : null}
                <span>
                  {diffReais > 0 ? "+" : ""}
                  {formatCurrency(diffReais)}
                </span>
              </p>
              <p
                className={`mt-1.5 text-xs font-mono tabular-nums font-medium ${
                  diffPercent.direction === "up"
                    ? "text-rose-600"
                    : diffPercent.direction === "down"
                      ? "text-emerald-700"
                      : "text-slate-500"
                }`}
              >
                {diffPercent.label} em relação ao pagamento anterior
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-2xl font-mono tabular-nums font-semibold text-slate-400">—</p>
              <p className="mt-1.5 text-xs text-slate-400">
                Aguardando novo pagamento para comparação
              </p>
            </>
          )}
        </div>
      </div>

      {/* Price Evolution Chart */}
      <section className="surface-card rounded-xl border p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Gráfico de histórico de preços
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Evolução dos valores efetivamente pagos ao longo do tempo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: "todos", label: "Todo o histórico" },
                  { id: "3m", label: "Últimos 3 meses" },
                  { id: "mes", label: "Por mês" },
                ] as const
              ).map((opt) => (
                <Button
                  variant="migration"
                  size="migration"
                  key={opt.id}
                  type="button"
                  onClick={() => setPeriodFilter(opt.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    periodFilter === opt.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </Button>
              ))}
            </div>

            {periodFilter === "mes" && (
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                aria-label="Selecionar mês"
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-xs text-slate-700"
              >
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {m.split("-").reverse().join("/")}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <PriceHistoryChart
          points={sortedAscChart.map((p) => ({ date: p.date, value: p.amount }))}
          height={220}
        />
      </section>

      {/* Preserved Payments History Table (Desktop) & List (Mobile) */}
      <section className="surface-card rounded-xl border overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Histórico de pagamentos</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cada pagamento é preservado individualmente sem alterar valores anteriores
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {sortedDesc.length} registro(s)
          </span>
        </div>

        {sortedDesc.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Nenhum pagamento encontrado para o filtro selecionado.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                    <th className="py-3 px-5">Data do pagamento</th>
                    <th className="py-3 px-5">Fornecedor</th>
                    <th className="py-3 px-5">Forma de pagamento</th>
                    <th className="py-3 px-5">Observações</th>
                    <th className="py-3 px-5 text-right">Variação</th>
                    <th className="py-3 px-5 text-right">Valor pago</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {sortedDesc.map((entry, idx) => {
                    const older = sortedDesc[idx + 1];
                    const diffVal = older ? entry.amount - older.amount : null;
                    const delta = older ? formatPercentDelta(entry.amount, older.amount) : null;

                    return (
                      <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5 font-mono tabular-nums text-xs font-medium text-slate-700 whitespace-nowrap">
                          {formatDateBR(entry.date)}
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-700 whitespace-nowrap">
                          {entry.supplier}
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-600 whitespace-nowrap">
                          {entry.paymentMethod}
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-500 max-w-xs">
                          {entry.notes || "—"}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                          {delta && diffVal !== null && delta.direction !== "neutral" ? (
                            <span className={diffVal > 0 ? "text-rose-600" : "text-emerald-700"}>
                              {diffVal > 0 ? "+" : ""}
                              {formatCurrency(diffVal)} ({delta.label})
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatCurrency(entry.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100">
              {sortedDesc.map((entry, idx) => {
                const older = sortedDesc[idx + 1];
                const diffVal = older ? entry.amount - older.amount : null;
                const delta = older ? formatPercentDelta(entry.amount, older.amount) : null;

                return (
                  <div key={entry.id} className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono tabular-nums font-semibold text-slate-800">
                          {formatDateBR(entry.date)}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {entry.supplier} · {entry.paymentMethod}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                          {formatCurrency(entry.amount)}
                        </p>
                        {delta && diffVal !== null && delta.direction !== "neutral" && (
                          <p
                            className={`text-[11px] font-mono tabular-nums ${
                              diffVal > 0 ? "text-rose-600" : "text-emerald-700"
                            }`}
                          >
                            {diffVal > 0 ? "+" : ""}
                            {formatCurrency(diffVal)} ({delta.label})
                          </p>
                        )}
                      </div>
                    </div>
                    {entry.notes && (
                      <p className="text-xs text-slate-500 leading-relaxed">{entry.notes}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
