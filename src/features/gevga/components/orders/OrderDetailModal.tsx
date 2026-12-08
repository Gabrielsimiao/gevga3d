import { Button } from "@/components/ui/button";
import React from "react";
import { Calendar, CheckCircle2, Edit3, Package, PenLine, User } from "lucide-react";
import { Modal } from "../ui/Modal";
import { OrderStatusLabel } from "../ui/StatusText";
import { OrderItem } from "../../types";
import { formatCurrency, formatDateBR } from "../../utils/format";
import {
  getDeliveryInfo,
  getEffectiveOrderStatus,
  getOrderTotalQuantity,
} from "../../utils/orders";

interface OrderDetailModalProps {
  order: OrderItem | null;
  onClose: () => void;
  onEdit: (order: OrderItem) => void;
  onRequestComplete: (order: OrderItem) => void;
  onOpenCustomer?: (customerId: string) => void;
}

export function OrderDetailModal({
  order,
  onClose,
  onEdit,
  onRequestComplete,
  onOpenCustomer,
}: OrderDetailModalProps) {
  if (!order) return null;

  const effStatus = getEffectiveOrderStatus(order);
  const deliveryInfo = getDeliveryInfo(order);
  const totalUnits = getOrderTotalQuantity(order);

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title={`Pedido ${order.orderNumber}`}
      subtitle={`Registrado em ${formatDateBR(order.date)}`}
      maxWidthClass="sm:max-w-xl"
    >
      <div className="space-y-5">
        {/* Cliente e Status */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Cliente</span>
            </p>
            {onOpenCustomer ? (
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCustomer(order.customerId);
                }}
                className="text-sm font-semibold text-blue-600 hover:text-blue-700 mt-0.5 text-left cursor-pointer"
              >
                {order.customerName}
              </Button>
            ) : (
              <p className="text-sm font-semibold text-slate-900 mt-0.5">{order.customerName}</p>
            )}
          </div>

          <div className="flex flex-col sm:items-end gap-1">
            <OrderStatusLabel status={effStatus} />
            <span className="text-xs font-mono tabular-nums text-slate-600 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Entrega prevista: {formatDateBR(order.deliveryDate)}
            </span>
            {deliveryInfo.label && (
              <span
                className={`text-xs font-medium ${
                  deliveryInfo.urgency === "overdue"
                    ? "text-rose-600"
                    : deliveryInfo.urgency === "due-soon"
                      ? "text-amber-700"
                      : "text-emerald-700"
                }`}
              >
                {deliveryInfo.label}
              </span>
            )}
          </div>
        </div>

        {/* Produtos do pedido */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-800">
              Produtos do pedido ({order.items.length})
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {totalUnits} unidade(s) no total
            </span>
          </div>

          <div className="rounded-xl border border-slate-200/80 divide-y divide-slate-100 bg-white overflow-hidden">
            {order.items.map((item) => (
              <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{item.productName}</p>
                  <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1.5">
                    {item.origin === "catalog" ? (
                      <>
                        <Package className="w-3.5 h-3.5 text-blue-600" />
                        <span>Catálogo</span>
                      </>
                    ) : (
                      <>
                        <PenLine className="w-3.5 h-3.5 text-slate-500" />
                        <span>Produto manual</span>
                      </>
                    )}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-sm font-semibold text-slate-800 shrink-0">
                  {item.quantity}x
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Valor total do pedido */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3.5 flex items-center justify-between gap-4">
          <span className="text-xs font-semibold text-slate-700">Valor total do pedido</span>
          <span className="text-lg font-mono tabular-nums font-semibold text-slate-900">
            {formatCurrency(order.totalValue)}
          </span>
        </div>

        {/* Observações */}
        {order.notes && (
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-700">Observações</p>
            <p className="text-xs text-slate-600 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 leading-relaxed">
              {order.notes}
            </p>
          </div>
        )}

        {/* Ações */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => {
              onClose();
              onEdit(order);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            <span>Editar pedido</span>
          </Button>

          <div className="flex flex-col-reverse sm:flex-row gap-2">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Fechar
            </Button>
            {order.status !== "Concluído" && (
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => {
                  onClose();
                  onRequestComplete(order);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Marcar como concluído</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
