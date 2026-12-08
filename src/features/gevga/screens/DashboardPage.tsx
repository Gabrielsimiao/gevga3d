import { Button } from "@/components/ui/button";
import React from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  Clock,
  Package,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { KpiCard } from "../components/ui/KpiCard";
import { OrderStatusLabel } from "../components/ui/StatusText";
import { CashflowBarChart } from "../components/charts/CashflowBarChart";
import {
  ExpenseEntry,
  IncomeEntry,
  MonthlyCashflowPoint,
  OrderItem,
  PageId,
  ProductItem,
} from "../types";
import { formatCurrency, formatDateBR } from "../utils/format";
import { formatOrderItemsSummary, getEffectiveOrderStatus } from "../utils/orders";

interface DashboardPageProps {
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  orders: OrderItem[];
  products: ProductItem[];
  monthlyCashflow: MonthlyCashflowPoint[];
  onNavigate: (page: PageId) => void;
}

export function DashboardPage({
  incomes,
  expenses,
  orders,
  products,
  monthlyCashflow,
  onNavigate,
}: DashboardPageProps) {
  const monthIncomes = incomes
    .filter((i) => i.date.startsWith("2026-12"))
    .reduce((acc, i) => acc + i.amount, 0);
  const monthExpenses = expenses
    .filter((e) => e.date.startsWith("2026-12"))
    .reduce((acc, e) => acc + e.amount, 0);

  // Add base demonstrative monthly balance + live demo entries
  const totalIncomesMonth = 5902 + monthIncomes; // ~8.420 base demo
  const totalExpensesMonth = 1471.2 + monthExpenses; // ~3.640 base demo
  const monthResult = totalIncomesMonth - totalExpensesMonth;
  const currentBalance = 14860.4 + (monthIncomes - 2518) - (monthExpenses - 2168.8);

  const activeOrders = orders.filter((o) => o.status !== "Concluído");
  const overdueOrders = orders.filter((o) => getEffectiveOrderStatus(o) === "Atrasado");
  const pendingOrders = orders.filter((o) => getEffectiveOrderStatus(o) === "Pendente");
  const attentionOrders = [...overdueOrders, ...pendingOrders].sort((a, b) =>
    a.deliveryDate.localeCompare(b.deliveryDate),
  );

  const recentMovements = [
    ...incomes.map((i) => ({
      id: i.id,
      type: "entrada" as const,
      title: i.description,
      meta: `${i.category} · ${i.paymentMethod}`,
      date: i.date,
      amount: i.amount,
    })),
    ...expenses.map((e) => ({
      id: e.id,
      type: "saida" as const,
      title: e.description,
      meta: `${e.category} · ${e.supplier || e.paymentMethod}`,
      date: e.date,
      amount: e.amount,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const recentOrders = [...orders].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);

  const operatingMargin = totalIncomesMonth > 0 ? (monthResult / totalIncomesMonth) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* 6 Primary KPI Cards */}
      <section aria-label="Indicadores principais">
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4 items-stretch">
          <KpiCard
            label="Saldo atual"
            value={formatCurrency(currentBalance)}
            icon={Wallet}
            variationText="+14,2% vs. mês anterior"
            variationTone="positive"
            iconColorClass="text-blue-600 bg-blue-50"
            compactMobile
            onClick={() => onNavigate("financeiro-visao-geral")}
          />
          <KpiCard
            label="Total de entradas do mês"
            value={formatCurrency(totalIncomesMonth)}
            icon={ArrowUpRight}
            variationText="+17,1% vs. mês anterior"
            variationTone="positive"
            iconColorClass="text-emerald-700 bg-emerald-50"
            compactMobile
            onClick={() => onNavigate("financeiro-entradas")}
          />
          <KpiCard
            label="Total de saídas do mês"
            value={formatCurrency(totalExpensesMonth)}
            icon={ArrowDownLeft}
            variationText="+7,6% vs. mês anterior"
            variationTone="neutral"
            iconColorClass="text-rose-600 bg-rose-50"
            compactMobile
            onClick={() => onNavigate("financeiro-saidas")}
          />
          <KpiCard
            label="Resultado financeiro do mês"
            value={formatCurrency(monthResult)}
            icon={TrendingUp}
            variationText={`Margem operacional de ${operatingMargin.toFixed(1).replace(".", ",")}%`}
            variationTone={monthResult >= 0 ? "positive" : "negative"}
            iconColorClass="text-blue-600 bg-blue-50"
            compactMobile
            onClick={() => onNavigate("financeiro-visao-geral")}
          />
          <KpiCard
            label="Pedidos em andamento"
            value={String(activeOrders.length)}
            icon={ClipboardList}
            variationText={
              overdueOrders.length > 0
                ? `${overdueOrders.length} atrasado(s) · ${pendingOrders.length} pendente(s)`
                : `${pendingOrders.length} pendente(s)`
            }
            variationTone={overdueOrders.length > 0 ? "negative" : "neutral"}
            iconColorClass="text-amber-700 bg-amber-50"
            className="col-span-2 sm:col-span-1"
            onClick={() => onNavigate("pedidos")}
          />
          <KpiCard
            label="Produtos cadastrados"
            value={String(products.length)}
            icon={Package}
            variationText={`${products.filter((p) => p.status === "Ativo").length} ativos no catálogo`}
            variationTone="neutral"
            iconColorClass="text-slate-700 bg-slate-100"
            className="col-span-2 sm:col-span-1"
            onClick={() => onNavigate("produtos")}
          />
        </div>
      </section>

      {/* Chart + Financial Summary */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 surface-card rounded-xl border p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Entradas e saídas por mês</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Evolução semestral do fluxo de caixa operacional
              </p>
            </div>
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => onNavigate("financeiro-visao-geral")}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 min-h-[36px] px-2 cursor-pointer"
            >
              <span>Ver financeiro</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          <CashflowBarChart data={monthlyCashflow} />
        </div>

        <div className="surface-card rounded-xl border p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Desempenho financeiro</h2>
            <p className="text-xs text-slate-500 mt-0.5">Indicadores resumidos de dezembro</p>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Meta de receita mensal</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {Math.min(100, Math.round((totalIncomesMonth / 10000) * 100))}% de R$ 10.000
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden shadow-[inset_0_1px_2px_rgba(15,23,42,0.08)]">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-blue-500 rounded-full shadow-[0_1px_2px_rgba(37,99,235,0.3)]"
                    style={{ width: `${Math.min(100, (totalIncomesMonth / 10000) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">Margem líquida estimada</span>
                <span className="text-sm font-mono tabular-nums font-semibold text-emerald-700">
                  {operatingMargin.toFixed(1).replace(".", ",")}%
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">Ticket médio de pedidos</span>
                <span className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                  {formatCurrency(
                    orders.reduce((s, o) => s + o.totalValue, 0) / Math.max(1, orders.length),
                  )}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">Despesas fixas + insumos</span>
                <span className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                  {formatCurrency(totalExpensesMonth)}
                </span>
              </div>
            </div>
          </div>

          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => onNavigate("relatorios")}
            className="mt-6 w-full min-h-[44px] rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Explorar relatórios completos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </section>

      {/* Bottom 3-Column Operational Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Últimas movimentações */}
        <div className="surface-card rounded-xl border p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Últimas movimentações</h2>
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => onNavigate("financeiro-visao-geral")}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Ver todas
            </Button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentMovements.map((m) => (
              <div
                key={m.id}
                className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{m.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {m.meta} · {formatDateBR(m.date)}
                  </p>
                </div>
                <span
                  className={`text-sm font-mono tabular-nums font-semibold whitespace-nowrap shrink-0 ${
                    m.type === "entrada" ? "text-emerald-700" : "text-slate-800"
                  }`}
                >
                  {m.type === "entrada" ? "+" : "-"}
                  {formatCurrency(m.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pedidos recentes */}
        <div className="surface-card rounded-xl border p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Pedidos recentes</h2>
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => onNavigate("pedidos")}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Gerenciar
            </Button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">
                    <span className="font-mono text-slate-500 mr-1.5">{order.orderNumber}</span>
                    {order.customerName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {formatOrderItemsSummary(order)}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <OrderStatusLabel status={getEffectiveOrderStatus(order)} />
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      Entrega {formatDateBR(order.deliveryDate)}
                    </span>
                  </div>
                </div>
                <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap shrink-0">
                  {formatCurrency(order.totalValue)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pendentes e atrasados */}
        <div className="surface-card rounded-xl border p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Pendentes e atrasados</h2>
            <span className="text-xs font-mono tabular-nums text-amber-700 font-medium">
              {attentionOrders.length} na fila
            </span>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {attentionOrders.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Nenhum pedido pendente ou atrasado no momento.
              </p>
            ) : (
              attentionOrders.slice(0, 4).map((order) => {
                const eff = getEffectiveOrderStatus(order);
                return (
                  <div key={order.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-800 truncate">
                        {order.orderNumber} · {order.customerName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-mono tabular-nums font-medium shrink-0 ${
                          eff === "Atrasado" ? "text-rose-600" : "text-amber-700"
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {formatDateBR(order.deliveryDate)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 truncate">
                      {formatOrderItemsSummary(order)}
                    </p>
                    <div className="mt-1">
                      <OrderStatusLabel status={eff} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => onNavigate("pedidos")}
            className="mt-4 w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Abrir fila de pedidos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </section>
    </div>
  );
}
