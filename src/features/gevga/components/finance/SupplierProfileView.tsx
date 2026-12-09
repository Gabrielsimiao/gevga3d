import { Button } from "@/components/ui/button";
import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  Mail,
  PauseCircle,
  Phone,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
  User,
  Wallet,
} from "lucide-react";
import { ActiveStatusLabel } from "../ui/StatusText";
import { getCategoryColor } from "./CategoryManagerModal";
import { CategoryItem, ExpenseEntry, SupplierItem } from "../../types";
import { formatCurrency, formatDateBR } from "../../utils/format";
import { matchesPeriod } from '../../utils/financial-analysis';

interface SupplierProfileViewProps {
  supplier: SupplierItem;
  expenses: ExpenseEntry[];
  categories: CategoryItem[];
  onBack: () => void;
  onEditSupplier: (supplier: SupplierItem) => void;
  onRequestToggleStatus: (supplier: SupplierItem) => void;
  onNewExpenseForSupplier: (supplier: SupplierItem) => void;
  onEditExpense: (expense: ExpenseEntry) => void;
  onRequestDeleteExpense: (expense: ExpenseEntry) => void;
  onToggleExpensePaid: (id: string, origin?: { x: number; y: number }) => void;
}

const MONTH_LABELS: Record<string, string> = {
  "01": "Janeiro",
  "02": "Fevereiro",
  "03": "Março",
  "04": "Abril",
  "05": "Maio",
  "06": "Junho",
  "07": "Julho",
  "08": "Agosto",
  "09": "Setembro",
  "10": "Outubro",
  "11": "Novembro",
  "12": "Dezembro",
};

function formatMonthLabel(ym: string): string {
  const [year, month] = ym.split("-");
  if (!year || !month) return ym;
  return `${MONTH_LABELS[month] || month} ${year}`;
}

function getEventOrigin(e: React.MouseEvent<HTMLElement>): { x: number; y: number } {
  const rect = e.currentTarget.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

export function SupplierProfileView({
  supplier,
  expenses,
  categories,
  onBack,
  onEditSupplier,
  onRequestToggleStatus,
  onNewExpenseForSupplier,
  onEditExpense,
  onRequestDeleteExpense,
  onToggleExpensePaid,
}: SupplierProfileViewProps) {
  const [periodFilter, setPeriodFilter] = useState<string>("todos");
  const [now] = useState(() => new Date());
  const [categoryFilter, setCategoryFilter] = useState<string>("todas");

  const sortedExpenses = useMemo(
    () => [...expenses].sort((a, b) => b.date.localeCompare(a.date)),
    [expenses],
  );

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    sortedExpenses.forEach((e) => {
      if (e.date && e.date.length >= 7) {
        months.add(e.date.slice(0, 7));
      }
    });
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [sortedExpenses]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    categories.forEach((c) => set.add(c.name));
    sortedExpenses.forEach((e) => set.add(e.category));
    return Array.from(set);
  }, [categories, sortedExpenses]);

  const filteredExpenses = useMemo(() => {
    return sortedExpenses.filter((e) => {
      if (periodFilter === "ultimos-3-meses") {
        if (!matchesPeriod(e.date, 'ultimos-3-meses', now)) return false;
      } else if (periodFilter !== "todos" && !e.date.startsWith(periodFilter)) {
        return false;
      }
      if (categoryFilter !== "todas" && e.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [sortedExpenses, periodFilter, categoryFilter, now]);

  const totalSpent = useMemo(
    () => sortedExpenses.reduce((sum, e) => sum + e.amount, 0),
    [sortedExpenses],
  );
  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses],
  );
  const paidCount = useMemo(() => sortedExpenses.filter((e) => e.isPaid).length, [sortedExpenses]);
  const pendingCount = sortedExpenses.length - paidCount;
  const latestExpense = sortedExpenses[0] || null;
  const hasActiveFilter = periodFilter !== "todos" || categoryFilter !== "todas";

  return (
    <div className="space-y-6">
      {/* Top Bar */}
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
            <span>Voltar</span>
          </Button>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-xl font-semibold text-slate-900">{supplier.name}</h2>
            <ActiveStatusLabel status={supplier.status} />
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-700">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              {supplier.phone}
            </span>
            {supplier.contactName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  {supplier.contactName}
                </span>
              </>
            )}
            {supplier.document && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-600">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  {supplier.document}
                </span>
              </>
            )}
            {supplier.email && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {supplier.email}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>Fornecedor desde {formatDateBR(supplier.createdAt)}</span>
          </div>

          {supplier.notes && <p className="text-xs text-slate-500 pt-1">{supplier.notes}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {supplier.status === "Ativo" ? (
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => onNewExpenseForSupplier(supplier)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova saída para este fornecedor</span>
            </Button>
          ) : (
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => onRequestToggleStatus(supplier)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reativar fornecedor</span>
            </Button>
          )}

          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => onEditSupplier(supplier)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Editar dados</span>
          </Button>

          {supplier.status === "Ativo" && (
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => onRequestToggleStatus(supplier)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200 text-slate-600 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              <span>Desativar</span>
            </Button>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="surface-kpi rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Total gasto com o fornecedor</p>
            <p className="mt-2 text-2xl font-mono tabular-nums font-bold text-slate-900">
              {formatCurrency(totalSpent)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
              Ticket médio:{" "}
              {formatCurrency(sortedExpenses.length > 0 ? totalSpent / sortedExpenses.length : 0)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl icon-pedestal icon-pedestal-rose flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="surface-kpi rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Quantidade de compras</p>
            <p className="mt-2 text-2xl font-mono tabular-nums font-bold text-slate-900">
              {sortedExpenses.length}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {paidCount} paga(s) · {pendingCount} pendente(s)
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="surface-kpi rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Última compra</p>
            <p className="mt-2 text-2xl font-mono tabular-nums font-bold text-slate-900">
              {latestExpense ? formatDateBR(latestExpense.date) : "—"}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 truncate max-w-[190px]">
              {latestExpense ? latestExpense.description : "Sem saídas vinculadas"}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl icon-pedestal icon-pedestal-slate flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="surface-kpi rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Primeiro cadastro</p>
            <p className="mt-2 text-2xl font-mono tabular-nums font-bold text-slate-900">
              {formatDateBR(supplier.createdAt)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {supplier.status === "Ativo"
                ? "Fornecedor ativo para novas saídas"
                : "Desativado para novas seleções"}
            </p>
          </div>
          <div
            className={`w-10 h-10 rounded-xl icon-pedestal flex items-center justify-center shrink-0 ${
              supplier.status === "Ativo" ? "icon-pedestal-emerald" : "icon-pedestal-slate"
            }`}
          >
            {supplier.status === "Ativo" ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <PauseCircle className="w-5 h-5" />
            )}
          </div>
        </div>
      </div>

      {/* Purchase / Expense History with Period & Category Filters */}
      <section className="surface-card rounded-xl border overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Histórico completo de compras e saídas
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Todas as despesas vinculadas a {supplier.name}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              aria-label="Filtrar histórico do fornecedor por período"
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="todos">Todos os períodos</option>
              <option value="ultimos-3-meses">Últimos 3 meses</option>
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLabel(ym)}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filtrar histórico do fornecedor por categoria"
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="todas">Todas as categorias</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {hasActiveFilter && (
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => {
                  setPeriodFilter("todos");
                  setCategoryFilter("todas");
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Limpar filtros
              </Button>
            )}
          </div>
        </div>

        <div className="px-5 py-2.5 bg-slate-50/60 border-b border-slate-100 flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-500">{filteredExpenses.length} lançamento(s) exibido(s)</span>
          <span className="font-mono tabular-nums font-semibold text-slate-900">
            Total filtrado: {formatCurrency(filteredTotal)}
          </span>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {sortedExpenses.length === 0
              ? "Este fornecedor ainda não possui compras ou saídas vinculadas."
              : "Nenhuma compra encontrada para os filtros selecionados."}
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/40">
                    <th className="py-3 px-5">Data do lançamento</th>
                    <th className="py-3 px-4">Descrição da compra</th>
                    <th className="py-3 px-4">Categoria</th>
                    <th className="py-3 px-4">Pagamento</th>
                    <th className="py-3 px-4 text-right">Valor pago</th>
                    <th className="py-3 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredExpenses.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span className="font-mono tabular-nums text-xs text-slate-700 block">
                          {formatDateBR(item.date)}
                        </span>
                        {item.isPaid && item.paidDate ? (
                          <span className="font-mono tabular-nums text-[11px] text-emerald-700 block mt-0.5">
                            Pago em {formatDateBR(item.paidDate)}
                          </span>
                        ) : (
                          <span className="text-[11px] text-amber-700 block mt-0.5">Pendente</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900">{item.description}</p>
                        {item.notes && (
                          <p className="text-xs text-slate-400 mt-0.5">{item.notes}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: getCategoryColor(item.category, categories),
                            }}
                            aria-hidden="true"
                          />
                          <span>{item.category}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span className="text-xs text-slate-600">{item.paymentMethod}</span>
                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={(e) => onToggleExpensePaid(item.id, getEventOrigin(e))}
                            className={`text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                              item.isPaid
                                ? "text-emerald-700 hover:text-emerald-800"
                                : "text-rose-600 hover:text-rose-700"
                            }`}
                          >
                            {item.isPaid ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Pago</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3" />
                                <span>Marcar pago</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(item.amount)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={() => onEditExpense(item)}
                            aria-label={`Editar ${item.description}`}
                            title="Editar saída"
                            className="min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={() => onRequestDeleteExpense(item)}
                            aria-label={`Excluir ${item.description}`}
                            title="Excluir saída"
                            className="min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 hover:border-rose-200 inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100">
              {filteredExpenses.map((item) => (
                <div key={item.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-slate-900 leading-snug">
                      {item.description}
                    </p>
                    <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap shrink-0">
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: getCategoryColor(item.category, categories),
                      }}
                      aria-hidden="true"
                    />
                    <span>
                      {item.category} · {item.paymentMethod} · Data: {formatDateBR(item.date)}
                    </span>
                  </p>
                  {item.notes && <p className="text-xs text-slate-400">{item.notes}</p>}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <Button
                      variant="migration"
                      size="migration"
                      type="button"
                      onClick={(e) => onToggleExpensePaid(item.id, getEventOrigin(e))}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                        item.isPaid
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                          : "bg-rose-600 text-white hover:bg-rose-700"
                      }`}
                    >
                      {item.isPaid ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Pago</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-4 h-4 shrink-0" />
                          <span>Marcar pago</span>
                        </>
                      )}
                    </Button>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="migration"
                        size="migration"
                        type="button"
                        onClick={() => onEditExpense(item)}
                        aria-label={`Editar ${item.description}`}
                        className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </Button>
                      <Button
                        variant="migration"
                        size="migration"
                        type="button"
                        onClick={() => onRequestDeleteExpense(item)}
                        aria-label={`Excluir ${item.description}`}
                        className="min-h-[44px] min-w-[44px] p-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
