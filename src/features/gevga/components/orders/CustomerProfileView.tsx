import { Button } from "@/components/ui/button";
import React from "react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  Phone,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { OrderStatusLabel } from "../ui/StatusText";
import { CustomerItem, OrderItem } from "../../types";
import { formatCurrency, formatDateBR } from "../../utils/format";
import {
  formatOrderItemsSummary,
  getDeliveryInfo,
  getEffectiveOrderStatus,
  getOrderTotalQuantity,
} from "../../utils/orders";

interface CustomerProfileViewProps {
  customer: CustomerItem;
  orders: OrderItem[];
  recentlyCompletedId?: string | null;
  onBack: () => void;
  onEditCustomer: (customer: CustomerItem) => void;
  onNewOrderForCustomer: (customer: CustomerItem) => void;
  onViewOrder: (order: OrderItem) => void;
  onRequestCompleteOrder: (order: OrderItem) => void;
  onEditOrder: (order: OrderItem) => void;
  onRequestDeleteOrder: (order: OrderItem) => void;
}

export function CustomerProfileView({
  customer,
  orders,
  recentlyCompletedId,
  onBack,
  onEditCustomer,
  onNewOrderForCustomer,
  onViewOrder,
  onRequestCompleteOrder,
  onEditOrder,
  onRequestDeleteOrder,
}: CustomerProfileViewProps) {
  const sortedOrders = [...orders].sort((a, b) => b.date.localeCompare(a.date));
  const totalSpent = sortedOrders.reduce((sum, o) => sum + o.totalValue, 0);
  const latestOrder = sortedOrders[0];
  const openOrdersCount = sortedOrders.filter((o) => o.status !== "Concluído").length;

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

          <h2 className="text-xl font-semibold text-slate-900">{customer.name}</h2>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-700">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              {customer.phone}
            </span>
            <span aria-hidden="true">·</span>
            <span>Cliente desde {formatDateBR(customer.createdAt)}</span>
          </div>

          {customer.notes && <p className="text-xs text-slate-500 pt-1">{customer.notes}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => onNewOrderForCustomer(customer)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo pedido para este cliente</span>
          </Button>

          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => onEditCustomer(customer)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Editar dados</span>
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="surface-kpi rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Total de pedidos</p>
            <p className="mt-2 text-2xl font-mono tabular-nums font-bold text-slate-900">
              {sortedOrders.length}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {openOrdersCount} em andamento · {sortedOrders.length - openOrdersCount} concluído(s)
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="surface-kpi rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Total financeiro</p>
            <p className="mt-2 text-2xl font-mono tabular-nums font-bold text-slate-900">
              {formatCurrency(totalSpent)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              Ticket médio:{" "}
              {formatCurrency(sortedOrders.length > 0 ? totalSpent / sortedOrders.length : 0)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl icon-pedestal icon-pedestal-emerald flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="surface-kpi rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Último pedido</p>
            <p className="mt-2 text-2xl font-mono tabular-nums font-bold text-slate-900">
              {latestOrder ? formatDateBR(latestOrder.date) : "—"}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 truncate max-w-[190px]">
              {latestOrder
                ? `${latestOrder.orderNumber} · ${formatOrderItemsSummary(latestOrder)}`
                : "Sem pedidos"}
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
              {formatDateBR(customer.createdAt)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">Cadastro ativo na base</p>
          </div>
          <div className="w-10 h-10 rounded-xl icon-pedestal icon-pedestal-emerald flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Complete Purchase History */}
      <section className="surface-card rounded-xl border overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Histórico completo de compras
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Todos os pedidos vinculados a {customer.name}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {sortedOrders.length} pedido(s)
          </span>
        </div>

        {sortedOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Este cliente ainda não possui pedidos registrados.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                    <th className="py-3 px-5">Pedido</th>
                    <th className="py-3 px-4">Produtos do pedido</th>
                    <th className="py-3 px-4 text-center">Qtd.</th>
                    <th className="py-3 px-4">Data do pedido</th>
                    <th className="py-3 px-4">Entrega prevista</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Valor</th>
                    <th className="py-3 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {sortedOrders.map((order) => {
                    const effStatus = getEffectiveOrderStatus(order);
                    const deliveryInfo = getDeliveryInfo(order);
                    const isJustCompleted = recentlyCompletedId === order.id;
                    const totalUnits = getOrderTotalQuantity(order);
                    return (
                      <tr
                        key={order.id}
                        className={`transition-colors duration-500 ${
                          isJustCompleted
                            ? "bg-emerald-50/90 ring-1 ring-inset ring-emerald-200"
                            : "hover:bg-slate-50/70"
                        }`}
                      >
                        <td className="py-3.5 px-5 font-mono tabular-nums font-medium text-slate-700 whitespace-nowrap">
                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={() => onViewOrder(order)}
                            className="hover:text-blue-600 cursor-pointer"
                          >
                            {order.orderNumber}
                          </Button>
                        </td>
                        <td className="py-3.5 px-4 text-slate-800">
                          <ul className="space-y-0.5">
                            {order.items.map((item) => (
                              <li key={item.id} className="text-xs leading-snug">
                                <span className="font-mono tabular-nums font-semibold text-slate-700 mr-1">
                                  {item.quantity}x
                                </span>
                                <span className="font-medium text-slate-900">
                                  {item.productName}
                                </span>
                                {item.origin === "manual" && (
                                  <span className="text-[11px] text-slate-400 ml-1">(manual)</span>
                                )}
                              </li>
                            ))}
                          </ul>
                          {order.notes && (
                            <p className="text-xs text-slate-400 mt-1">{order.notes}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono tabular-nums text-slate-700">
                          {totalUnits}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {formatDateBR(order.date)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="font-mono tabular-nums text-xs text-slate-700 block">
                            {formatDateBR(order.deliveryDate)}
                          </span>
                          {deliveryInfo.label && (
                            <span
                              className={`text-[11px] block mt-0.5 ${
                                deliveryInfo.urgency === "overdue"
                                  ? "text-rose-600 font-medium"
                                  : deliveryInfo.urgency === "due-soon"
                                    ? "text-amber-700 font-medium"
                                    : "text-emerald-700"
                              }`}
                            >
                              {deliveryInfo.label}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div
                            className={
                              isJustCompleted
                                ? "inline-block animate-[order-complete-pop_0.6s_cubic-bezier(0.22,1,0.36,1)]"
                                : "inline-block"
                            }
                          >
                            <OrderStatusLabel status={effStatus} />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatCurrency(order.totalValue)}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {order.status !== "Concluído" && (
                              <Button
                                variant="migration"
                                size="migration"
                                type="button"
                                onClick={() => onRequestCompleteOrder(order)}
                                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Concluir</span>
                              </Button>
                            )}
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => onViewOrder(order)}
                              aria-label={`Ver detalhes do pedido ${order.orderNumber}`}
                              title="Ver pedido"
                              className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-700 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => onEditOrder(order)}
                              aria-label={`Editar pedido ${order.orderNumber}`}
                              title="Editar pedido"
                              className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => onRequestDeleteOrder(order)}
                              aria-label={`Excluir pedido ${order.orderNumber}`}
                              title="Excluir pedido"
                              className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100">
              {sortedOrders.map((order) => {
                const effStatus = getEffectiveOrderStatus(order);
                const deliveryInfo = getDeliveryInfo(order);
                const isJustCompleted = recentlyCompletedId === order.id;
                return (
                  <div
                    key={order.id}
                    className={`p-4 space-y-2 transition-colors duration-500 ${
                      isJustCompleted ? "bg-emerald-50/90 ring-1 ring-inset ring-emerald-200" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-mono text-slate-500">
                          {order.orderNumber} · Pedido em {formatDateBR(order.date)}
                        </p>
                        <ul className="space-y-0.5 mt-1">
                          {order.items.map((item) => (
                            <li key={item.id} className="text-xs font-medium text-slate-900">
                              <span className="font-mono tabular-nums font-semibold mr-1">
                                {item.quantity}x
                              </span>
                              {item.productName}
                              {item.origin === "manual" && (
                                <span className="text-[11px] font-normal text-slate-400 ml-1">
                                  (manual)
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                        {formatCurrency(order.totalValue)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <div
                        className={
                          isJustCompleted
                            ? "inline-block animate-[order-complete-pop_0.6s_cubic-bezier(0.22,1,0.36,1)]"
                            : "inline-block"
                        }
                      >
                        <OrderStatusLabel status={effStatus} />
                      </div>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        Entrega: {formatDateBR(order.deliveryDate)}
                      </span>
                    </div>
                    {deliveryInfo.label && (
                      <p
                        className={`text-xs font-medium ${
                          deliveryInfo.urgency === "overdue"
                            ? "text-rose-600"
                            : deliveryInfo.urgency === "due-soon"
                              ? "text-amber-700"
                              : "text-emerald-700"
                        }`}
                      >
                        {deliveryInfo.label}
                      </p>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      {order.status !== "Concluído" ? (
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => onRequestCompleteOrder(order)}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Marcar como concluído</span>
                        </Button>
                      ) : (
                        <span className="text-xs text-emerald-700 font-medium">
                          Pedido concluído
                        </span>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => onViewOrder(order)}
                          aria-label={`Ver detalhes do pedido ${order.orderNumber}`}
                          className="min-h-[44px] min-w-[44px] p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-700 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => onEditOrder(order)}
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </Button>
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => onRequestDeleteOrder(order)}
                          aria-label={`Excluir pedido ${order.orderNumber}`}
                          className="min-h-[44px] min-w-[44px] p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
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
