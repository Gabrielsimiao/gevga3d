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
import { dashboardTotals } from "../utils/cashflow";

interface DashboardPageProps {
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  orders: OrderItem[];
  products: ProductItem[];
  monthlyCashflow: MonthlyCashflowPoint[];
  now: Date;
  onNavigate: (page: PageId) => void;
}

export function DashboardPage({
  incomes,
  expenses,
  orders,
  products,
  monthlyCashflow,
  now,
  onNavigate,
}: DashboardPageProps) {
  const { totalIncomesMonth, totalExpensesMonth, monthResult, currentBalance } = dashboardTotals(incomes, expenses, now);
  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(now);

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
            iconColorClass="text-blue-600 bg-blue-50"
            compactMobile
            onClick={() => onNavigate("financeiro-visao-geral")}
          />
          <KpiCard
            label="Total de entradas do mês"
            value={formatCurrency(totalIncomesMonth)}
            icon={ArrowUpRight}
            iconColorClass="text-emerald-700 bg-emerald-50"
            compactMobile
            onClick={() => onNavigate("financeiro-entradas")}
          />
          <KpiCard
            label="Total de saídas do mês"
            value={formatCurrency(totalExpensesMonth)}
            icon={ArrowDownLeft}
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
            <p className="text-xs text-slate-500 mt-0.5">Indicadores resumidos de {monthName}</p>

            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Receita recebida no mês</span>
                <span className="text-sm font-mono tabular-nums font-semibold text-foreground">
                  {formatCurrency(totalIncomesMonth)}
                </span>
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
            {recentMovements.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">Nenhuma movimentação registrada.</p>}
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
            {recentOrders.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">Nenhum pedido registrado.</p>}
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
