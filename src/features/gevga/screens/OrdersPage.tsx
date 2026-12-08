import { optionalField } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { Modal } from "../components/ui/Modal";
import { OrderStatusLabel } from "../components/ui/StatusText";
import { OrderFormModal } from "../components/orders/OrderFormModal";
import { OrderDetailModal } from "../components/orders/OrderDetailModal";
import { CustomerProfileView } from "../components/orders/CustomerProfileView";
import {
  CustomerItem,
  EffectiveOrderStatus,
  ManualOrderStatus,
  OrderItem,
  ProductItem,
} from "../types";
import { formatCurrency, formatDateBR, getTodayISO } from "../utils/format";
import {
  formatOrderItemsSummary,
  getDeliveryInfo,
  getEffectiveOrderStatus,
  getOrderTotalQuantity,
} from "../utils/orders";

interface OrdersPageProps {
  orders: OrderItem[];
  customers: CustomerItem[];
  products: ProductItem[];
  onSaveCustomer: (data: Omit<CustomerItem, "id" | "createdAt">, editId?: string) => CustomerItem;
  onAddOrder: (order: Omit<OrderItem, "id" | "orderNumber">) => void;
  onUpdateOrder: (order: OrderItem) => void;
  onUpdateStatus: (orderId: string, status: ManualOrderStatus) => void;
  onCompleteOrder: (
    orderId: string,
    completedDate: string,
    origin?: { x: number; y: number },
  ) => void;
  onDeleteOrder: (orderId: string) => void;
}

type OrdersTab = "pedidos" | "clientes";

const EFFECTIVE_STATUSES: EffectiveOrderStatus[] = [
  "Pendente",
  "Em produção",
  "Atrasado",
  "Concluído",
];

const FILTER_LABELS: Record<EffectiveOrderStatus, string> = {
  Pendente: "Pendentes",
  "Em produção": "Em produção",
  Atrasado: "Atrasados",
  Concluído: "Concluídos",
};

export function OrdersPage({
  orders,
  customers,
  products,
  onSaveCustomer,
  onAddOrder,
  onUpdateOrder,
  onUpdateStatus,
  onCompleteOrder,
  onDeleteOrder,
}: OrdersPageProps) {
  const [activeTab, setActiveTab] = useState<OrdersTab>("pedidos");
  const [statusFilter, setStatusFilter] = useState<"todos" | EffectiveOrderStatus>("todos");
  const [search, setSearch] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Selected customer profile view
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  // Order Form Modal (Create / Edit) & Detail View Modal
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderItem | null>(null);
  const [viewingOrder, setViewingOrder] = useState<OrderItem | null>(null);
  const [preselectedCustomer, setPreselectedCustomer] = useState<CustomerItem | null>(null);

  // Complete Order Confirmation Modal & Completion highlight
  const [completeTarget, setCompleteTarget] = useState<OrderItem | null>(null);
  const [completionDate, setCompletionDate] = useState(getTodayISO());
  const [deleteTarget, setDeleteTarget] = useState<OrderItem | null>(null);
  const [recentlyCompletedId, setRecentlyCompletedId] = useState<string | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, []);

  const triggerRowHighlight = (orderId: string) => {
    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }
    setRecentlyCompletedId(orderId);
    highlightTimeoutRef.current = window.setTimeout(() => {
      setRecentlyCompletedId(null);
      highlightTimeoutRef.current = null;
    }, 2200);
  };

  // Customer Create / Edit Modal
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerItem | null>(null);
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custNotes, setCustNotes] = useState("");
  const [custError, setCustError] = useState("");

  const todayISO = getTodayISO();

  const statusCounts = useMemo(() => {
    const map: Record<EffectiveOrderStatus, number> = {
      Pendente: 0,
      "Em produção": 0,
      Atrasado: 0,
      Concluído: 0,
    };
    orders.forEach((o) => {
      const eff = getEffectiveOrderStatus(o, todayISO);
      map[eff] += 1;
    });
    return map;
  }, [orders, todayISO]);

  const customerOrderStats = useMemo(() => {
    const counts: Record<string, number> = {};
    const totals: Record<string, number> = {};
    const latest: Record<string, OrderItem> = {};

    orders.forEach((o) => {
      counts[o.customerId] = (counts[o.customerId] || 0) + 1;
      totals[o.customerId] = (totals[o.customerId] || 0) + o.totalValue;
      const cur = latest[o.customerId];
      if (!cur || o.date > cur.date) {
        latest[o.customerId] = o;
      }
    });

    return { counts, totals, latest };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders
      .filter((o) => {
        const eff = getEffectiveOrderStatus(o, todayISO);
        if (statusFilter !== "todos" && eff !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            o.orderNumber.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.items.some((item) => item.productName.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        // Show non-concluded orders ordered by delivery date urgency, then concluded by date desc
        if (a.status === "Concluído" && b.status !== "Concluído") return 1;
        if (a.status !== "Concluído" && b.status === "Concluído") return -1;
        if (a.status !== "Concluído" && b.status !== "Concluído") {
          return a.deliveryDate.localeCompare(b.deliveryDate);
        }
        return b.date.localeCompare(a.date);
      });
  }, [orders, statusFilter, search, todayISO]);

  const filteredCustomers = useMemo(() => {
    return customers
      .filter((c) => {
        if (!customerSearch.trim()) return true;
        const q = customerSearch.toLowerCase();
        const digits = customerSearch.replace(/\D/g, "");
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          (digits.length >= 2 && c.phone.replace(/\D/g, "").includes(digits))
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [customers, customerSearch]);

  const activeProfileCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId],
  );

  const openNewOrderModal = (forCustomer?: CustomerItem | null) => {
    setEditingOrder(null);
    setPreselectedCustomer(forCustomer || null);
    setOrderModalOpen(true);
  };

  const openEditOrderModal = (order: OrderItem) => {
    setEditingOrder(order);
    setPreselectedCustomer(null);
    setOrderModalOpen(true);
  };

  const openCompleteConfirmation = (order: OrderItem) => {
    setCompleteTarget(order);
    setCompletionDate(getTodayISO());
  };

  const openCustomerModal = (customer?: CustomerItem) => {
    setCustError("");
    if (customer) {
      setEditingCustomer(customer);
      setCustName(customer.name);
      setCustPhone(customer.phone);
      setCustNotes(customer.notes || "");
    } else {
      setEditingCustomer(null);
      setCustName("");
      setCustPhone("");
      setCustNotes("");
    }
    setCustomerModalOpen(true);
  };

  const handleSaveCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = custName.trim();
    const trimmedPhone = custPhone.trim();
    if (!trimmedName || !trimmedPhone) {
      setCustError("Preencha nome e telefone/WhatsApp.");
      return;
    }

    if (!editingCustomer) {
      const normPhone = trimmedPhone.replace(/\D/g, "");
      const duplicate = customers.find(
        (c) =>
          c.name.trim().toLowerCase() === trimmedName.toLowerCase() ||
          (normPhone.length >= 8 && c.phone.replace(/\D/g, "") === normPhone),
      );
      if (duplicate) {
        setCustError(`Cliente já cadastrado (${duplicate.name} · ${duplicate.phone}).`);
        return;
      }
    }

    onSaveCustomer(
      {
        name: trimmedName,
        phone: trimmedPhone,
        ...optionalField("notes", custNotes.trim() || undefined),
      },
      editingCustomer?.id,
    );
    setCustomerModalOpen(false);
  };

  const handleSaveOrderFromModal = (
    payload: Omit<OrderItem, "id" | "orderNumber">,
    editOrderId?: string,
  ) => {
    if (editOrderId) {
      const existing = orders.find((o) => o.id === editOrderId);
      if (existing) {
        onUpdateOrder({
          ...existing,
          ...payload,
        });
        if (existing.status !== "Concluído" && payload.status === "Concluído") {
          triggerRowHighlight(existing.id);
        }
      }
      return;
    }
    onAddOrder(payload);
  };

  // Shared modals rendered in both profile view and main tabs
  const sharedModals = (
    <>
      <OrderFormModal
        open={orderModalOpen}
        onClose={() => {
          setOrderModalOpen(false);
          setEditingOrder(null);
          setPreselectedCustomer(null);
        }}
        editingOrder={editingOrder}
        preselectedCustomer={preselectedCustomer}
        customers={customers}
        customerOrderCounts={customerOrderStats.counts}
        products={products}
        onSaveCustomer={onSaveCustomer}
        onSaveOrder={handleSaveOrderFromModal}
      />

      <OrderDetailModal
        order={viewingOrder}
        onClose={() => setViewingOrder(null)}
        onEdit={(o) => openEditOrderModal(o)}
        onRequestComplete={(o) => openCompleteConfirmation(o)}
        onOpenCustomer={(custId) => setSelectedCustomerId(custId)}
      />

      {/* Confirmação: Marcar como concluído */}
      <Modal
        open={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        title="Marcar pedido como concluído"
        subtitle="O status será atualizado para Concluído e qualquer indicação de atraso será removida"
      >
        {completeTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const submitBtn = e.currentTarget.querySelector('button[type="submit"]');
              const rect = submitBtn?.getBoundingClientRect();
              const origin = rect
                ? {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2,
                  }
                : undefined;
              const completedOrderId = completeTarget.id;
              onCompleteOrder(completedOrderId, completionDate || getTodayISO(), origin);
              triggerRowHighlight(completedOrderId);
              setCompleteTarget(null);
            }}
            className="space-y-4"
          >
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                {completeTarget.orderNumber} · {completeTarget.customerName}
              </p>
              <p className="text-xs text-slate-600">
                {formatOrderItemsSummary(completeTarget)} ·{" "}
                <span className="font-mono tabular-nums font-medium">
                  {formatCurrency(completeTarget.totalValue)}
                </span>
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Data de conclusão
              </label>
              <input
                type="date"
                required
                value={completionDate}
                onChange={(e) => setCompletionDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setCompleteTarget(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                variant="migration"
                size="migration"
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirmar conclusão</span>
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Confirmação: Excluir pedido */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Excluir pedido"
        subtitle="Esta ação remove o pedido permanentemente da listagem e dos indicadores"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <div className="rounded-xl bg-rose-50/70 border border-rose-200/80 p-3.5 space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                {deleteTarget.orderNumber} · {deleteTarget.customerName}
              </p>
              <p className="text-xs text-slate-600">
                {formatOrderItemsSummary(deleteTarget)} ·{" "}
                <span className="font-mono tabular-nums font-medium">
                  {formatCurrency(deleteTarget.totalValue)}
                </span>
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => {
                  onDeleteOrder(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Excluir pedido</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Cadastrar / Editar Cliente */}
      <Modal
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        title={editingCustomer ? "Editar cliente" : "Novo cliente"}
        subtitle="Dados reutilizáveis para vincular pedidos e consultar histórico de compras"
      >
        <form onSubmit={handleSaveCustomerSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nome completo ou empresa
            </label>
            <input
              type="text"
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="Ex.: Marina Vasconcelos"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Telefone / WhatsApp
            </label>
            <input
              type="text"
              required
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder="Ex.: (41) 99999-0000"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Observações</label>
            <textarea
              rows={2}
              value={custNotes}
              onChange={(e) => setCustNotes(e.target.value)}
              placeholder="Preferências de entrega, acabamento ou contato..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {custError && <p className="text-xs text-rose-600 font-medium">{custError}</p>}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => setCustomerModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              variant="migration"
              size="migration"
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
            >
              {editingCustomer ? "Salvar alterações" : "Cadastrar cliente"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );

  // If inspecting an individual customer profile
  if (activeProfileCustomer) {
    const customerOrders = orders.filter((o) => o.customerId === activeProfileCustomer.id);
    return (
      <>
        <CustomerProfileView
          customer={activeProfileCustomer}
          orders={customerOrders}
          recentlyCompletedId={recentlyCompletedId}
          onBack={() => setSelectedCustomerId(null)}
          onEditCustomer={(c) => openCustomerModal(c)}
          onNewOrderForCustomer={(c) => openNewOrderModal(c)}
          onViewOrder={(o) => setViewingOrder(o)}
          onRequestCompleteOrder={openCompleteConfirmation}
          onEditOrder={openEditOrderModal}
          onRequestDeleteOrder={(o) => setDeleteTarget(o)}
        />
        {sharedModals}
      </>
    );
  }

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Top Tab Bar (Pedidos / Clientes) + Primary Action */}
      <div className="surface-card rounded-xl border p-3 sm:p-4 space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div
            role="tablist"
            aria-label="Seções de Pedidos e Clientes"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto"
          >
            <Button
              variant="migration"
              size="migration"
              type="button"
              role="tab"
              aria-selected={activeTab === "pedidos"}
              onClick={() => setActiveTab("pedidos")}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === "pedidos"
                  ? "bg-white text-blue-700 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ClipboardList
                className={`w-3.5 h-3.5 ${
                  activeTab === "pedidos" ? "text-blue-600" : "text-slate-400"
                }`}
              />
              <span>Pedidos ({orders.length})</span>
            </Button>
            <Button
              variant="migration"
              size="migration"
              type="button"
              role="tab"
              aria-selected={activeTab === "clientes"}
              onClick={() => setActiveTab("clientes")}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === "clientes"
                  ? "bg-white text-blue-700 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Users
                className={`w-3.5 h-3.5 ${
                  activeTab === "clientes" ? "text-blue-600" : "text-slate-400"
                }`}
              />
              <span>Clientes ({customers.length})</span>
            </Button>
          </div>

          {activeTab === "pedidos" ? (
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => openNewOrderModal()}
              className="min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo pedido</span>
            </Button>
          ) : (
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => openCustomerModal()}
              className="min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Novo cliente</span>
            </Button>
          )}
        </div>

        {/* Search & Status Filters for Pedidos */}
        {activeTab === "pedidos" ? (
          <div className="space-y-2.5 sm:space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Pesquisar por nome do cliente, produto ou nº do pedido..."
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                aria-label={mobileFiltersOpen ? "Ocultar filtros" : "Abrir filtros"}
                aria-expanded={mobileFiltersOpen}
                className={`md:hidden min-h-[44px] min-w-[44px] px-3 rounded-xl border inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                  mobileFiltersOpen || statusFilter !== "todos"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                {statusFilter !== "todos" && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-semibold inline-flex items-center justify-center leading-none">
                    1
                  </span>
                )}
              </Button>
            </div>

            {mobileFiltersOpen && (
              <div className="md:hidden rounded-xl surface-recessed p-2.5 flex flex-wrap items-center gap-1.5">
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={() => setStatusFilter("todos")}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    statusFilter === "todos"
                      ? "bg-blue-600 text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Todos ({orders.length})
                </Button>
                {EFFECTIVE_STATUSES.map((st) => (
                  <Button
                    variant="migration"
                    size="migration"
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      statusFilter === st
                        ? "bg-blue-600 text-white"
                        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {FILTER_LABELS[st]} ({statusCounts[st]})
                  </Button>
                ))}
              </div>
            )}

            <div className="hidden md:flex items-center gap-1.5 overflow-x-auto pb-1">
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setStatusFilter("todos")}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  statusFilter === "todos"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                Todos ({orders.length})
              </Button>
              {EFFECTIVE_STATUSES.map((st) => (
                <Button
                  variant="migration"
                  size="migration"
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    statusFilter === st
                      ? "bg-blue-600 text-white"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {FILTER_LABELS[st]} ({statusCounts[st]})
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder="Buscar cliente por nome ou telefone/WhatsApp..."
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        )}
      </div>

      {/* TAB 1: PEDIDOS */}
      {activeTab === "pedidos" && (
        <>
          {/* 4 Simplified Status Indicator Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {EFFECTIVE_STATUSES.map((st) => {
              const active = statusFilter === st;
              return (
                <Button
                  variant="migration"
                  size="migration"
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(active ? "todos" : st)}
                  className={`rounded-xl p-3 sm:p-4 text-left surface-kpi surface-kpi-interactive cursor-pointer ${
                    active ? "surface-kpi-selected" : ""
                  }`}
                >
                  <p className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900">
                    {statusCounts[st]}
                  </p>
                  <div className="mt-0.5 sm:mt-1">
                    <OrderStatusLabel status={st} />
                  </div>
                </Button>
              );
            })}
          </div>

          {/* Orders List: Desktop Table & Mobile Cards */}
          <div className="surface-card rounded-xl border overflow-hidden">
            {filteredOrders.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Nenhum pedido encontrado para os filtros atuais.
              </div>
            ) : (
              <>
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                        <th className="py-3 px-5">Pedido</th>
                        <th className="py-3 px-4">Cliente</th>
                        <th className="py-3 px-4">Produtos do pedido</th>
                        <th className="py-3 px-3 text-center">Qtd.</th>
                        <th className="py-3 px-4">Datas</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Valor total</th>
                        <th className="py-3 px-5 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredOrders.map((order) => {
                        const effStatus = getEffectiveOrderStatus(order, todayISO);
                        const deliveryInfo = getDeliveryInfo(order, todayISO);
                        const isJustCompleted = recentlyCompletedId === order.id;
                        const totalUnits = getOrderTotalQuantity(order);

                        return (
                          <tr
                            key={order.id}
                            className={`transition-colors duration-500 ${
                              isJustCompleted
                                ? "bg-emerald-50/90 ring-1 ring-inset ring-emerald-200"
                                : effStatus === "Atrasado"
                                  ? "bg-rose-50/30 hover:bg-rose-50/50"
                                  : "hover:bg-slate-50/70"
                            }`}
                          >
                            <td className="py-3.5 px-5 font-mono tabular-nums font-medium text-slate-700 whitespace-nowrap">
                              <Button
                                variant="migration"
                                size="migration"
                                type="button"
                                onClick={() => setViewingOrder(order)}
                                className="hover:text-blue-600 cursor-pointer"
                              >
                                {order.orderNumber}
                              </Button>
                            </td>
                            <td className="py-3.5 px-4">
                              <Button
                                variant="migration"
                                size="migration"
                                type="button"
                                onClick={() => setSelectedCustomerId(order.customerId)}
                                className="font-medium text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                              >
                                {order.customerName}
                              </Button>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600">
                              <ul className="space-y-0.5">
                                {order.items.map((item) => (
                                  <li key={item.id} className="text-xs leading-snug">
                                    <span className="font-mono tabular-nums font-semibold text-slate-700 mr-1">
                                      {item.quantity}x
                                    </span>
                                    <span className="font-medium text-slate-800">
                                      {item.productName}
                                    </span>
                                    {item.origin === "manual" && (
                                      <span className="text-[11px] text-slate-400 ml-1">
                                        (manual)
                                      </span>
                                    )}
                                  </li>
                                ))}
                              </ul>
                              {order.notes && (
                                <p className="text-xs text-slate-400 mt-1">{order.notes}</p>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-center font-mono tabular-nums text-slate-700">
                              {totalUnits}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="font-mono tabular-nums text-xs text-slate-500 block">
                                Pedido: {formatDateBR(order.date)}
                              </span>
                              <span
                                className={`font-mono tabular-nums text-xs block mt-0.5 font-medium ${
                                  deliveryInfo.urgency === "overdue"
                                    ? "text-rose-600"
                                    : deliveryInfo.urgency === "due-soon"
                                      ? "text-amber-700"
                                      : "text-slate-700"
                                }`}
                              >
                                Entrega: {formatDateBR(order.deliveryDate)}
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
                            <td className="py-3.5 px-4 whitespace-nowrap space-y-1.5">
                              <div
                                className={
                                  isJustCompleted
                                    ? "inline-block animate-[order-complete-pop_0.6s_cubic-bezier(0.22,1,0.36,1)]"
                                    : "inline-block"
                                }
                              >
                                <OrderStatusLabel status={effStatus} />
                              </div>
                              {order.status !== "Concluído" && (
                                <div>
                                  <select
                                    value={order.status}
                                    onChange={(e) =>
                                      onUpdateStatus(order.id, e.target.value as ManualOrderStatus)
                                    }
                                    aria-label={`Alterar etapa do pedido ${order.orderNumber}`}
                                    className="min-h-[32px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
                                  >
                                    <option value="Pendente">Pendente</option>
                                    <option value="Em produção">Em produção</option>
                                  </select>
                                </div>
                              )}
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
                                    onClick={() => openCompleteConfirmation(order)}
                                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>Marcar como concluído</span>
                                  </Button>
                                )}
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => setViewingOrder(order)}
                                  aria-label={`Ver detalhes do pedido ${order.orderNumber}`}
                                  title="Ver pedido"
                                  className="min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-700 inline-flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => openEditOrderModal(order)}
                                  aria-label={`Editar pedido ${order.orderNumber}`}
                                  title="Editar pedido"
                                  className="min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 inline-flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => setDeleteTarget(order)}
                                  aria-label={`Excluir pedido ${order.orderNumber}`}
                                  title="Excluir pedido"
                                  className="min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 inline-flex items-center justify-center transition-colors cursor-pointer"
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

                {/* Mobile & Tablet Card Layout */}
                <div className="lg:hidden divide-y divide-slate-100">
                  {filteredOrders.map((order) => {
                    const effStatus = getEffectiveOrderStatus(order, todayISO);
                    const deliveryInfo = getDeliveryInfo(order, todayISO);
                    const isJustCompleted = recentlyCompletedId === order.id;

                    return (
                      <div
                        key={order.id}
                        className={`p-3 sm:p-4 space-y-2 sm:space-y-3 transition-colors duration-500 ${
                          isJustCompleted
                            ? "bg-emerald-50/90 ring-1 ring-inset ring-emerald-200"
                            : effStatus === "Atrasado"
                              ? "bg-rose-50/25"
                              : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-mono text-slate-500">
                              {order.orderNumber} · Pedido em {formatDateBR(order.date)}
                            </p>
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => setSelectedCustomerId(order.customerId)}
                              className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left mt-0.5 cursor-pointer"
                            >
                              {order.customerName}
                            </Button>
                          </div>
                          <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap shrink-0">
                            {formatCurrency(order.totalValue)}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <ul className="space-y-0.5">
                            {order.items.map((item) => (
                              <li key={item.id} className="text-xs font-medium text-slate-700">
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
                          {order.notes && <p className="text-xs text-slate-400">{order.notes}</p>}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div
                            className={
                              isJustCompleted
                                ? "inline-block animate-[order-complete-pop_0.6s_cubic-bezier(0.22,1,0.36,1)]"
                                : "inline-block"
                            }
                          >
                            <OrderStatusLabel status={effStatus} />
                          </div>
                          <span
                            className={`font-mono tabular-nums font-medium ${
                              deliveryInfo.urgency === "overdue"
                                ? "text-rose-600"
                                : deliveryInfo.urgency === "due-soon"
                                  ? "text-amber-700"
                                  : "text-slate-600"
                            }`}
                          >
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

                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            {order.status !== "Concluído" && (
                              <>
                                <select
                                  value={order.status}
                                  onChange={(e) =>
                                    onUpdateStatus(order.id, e.target.value as ManualOrderStatus)
                                  }
                                  aria-label={`Alterar status do pedido ${order.orderNumber}`}
                                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700"
                                >
                                  <option value="Pendente">Pendente</option>
                                  <option value="Em produção">Em produção</option>
                                </select>

                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => openCompleteConfirmation(order)}
                                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                                  <span>Marcar como concluído</span>
                                </Button>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => setViewingOrder(order)}
                              aria-label={`Ver detalhes do pedido ${order.orderNumber}`}
                              className="min-h-[44px] min-w-[44px] p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-700 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => openEditOrderModal(order)}
                              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </Button>
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => setDeleteTarget(order)}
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
          </div>
        </>
      )}

      {/* TAB 2: CLIENTES */}
      {activeTab === "clientes" && (
        <div className="surface-card rounded-xl border overflow-hidden">
          {filteredCustomers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Nenhum cliente encontrado para a busca atual.
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                      <th className="py-3 px-5">Nome</th>
                      <th className="py-3 px-4">Telefone / WhatsApp</th>
                      <th className="py-3 px-4 text-center">Pedidos</th>
                      <th className="py-3 px-4">Último pedido</th>
                      <th className="py-3 px-4 text-right">Total comprado</th>
                      <th className="py-3 px-5 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredCustomers.map((c) => {
                      const count = customerOrderStats.counts[c.id] || 0;
                      const total = customerOrderStats.totals[c.id] || 0;
                      const latest = customerOrderStats.latest[c.id];
                      return (
                        <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-5">
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => setSelectedCustomerId(c.id)}
                              className="font-medium text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                            >
                              {c.name}
                            </Button>
                            {c.notes && (
                              <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xs">
                                {c.notes}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                            {c.phone}
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono tabular-nums font-medium text-slate-800">
                            {count}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {latest ? (
                              <span>
                                <span className="font-mono tabular-nums font-medium text-slate-800">
                                  {formatDateBR(latest.date)}
                                </span>{" "}
                                · {latest.orderNumber}
                              </span>
                            ) : (
                              <span className="text-slate-400">Sem pedidos</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                            {formatCurrency(total)}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => setSelectedCustomerId(c.id)}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-600" />
                              <span>Ver perfil</span>
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden divide-y divide-slate-100">
                {filteredCustomers.map((c) => {
                  const count = customerOrderStats.counts[c.id] || 0;
                  const total = customerOrderStats.totals[c.id] || 0;
                  const latest = customerOrderStats.latest[c.id];
                  return (
                    <Button
                      variant="migration"
                      size="migration"
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCustomerId(c.id)}
                      className="w-full text-left px-3.5 py-3 sm:p-4 space-y-1 sm:space-y-1.5 hover:bg-slate-50 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                        <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                          {formatCurrency(total)}
                        </span>
                      </div>
                      <p className="text-xs font-mono tabular-nums text-slate-500">
                        {c.phone} · {count} pedido(s)
                      </p>
                      <p className="text-xs text-slate-500">
                        Último pedido:{" "}
                        {latest
                          ? `${formatDateBR(latest.date)} (${latest.orderNumber})`
                          : "Nenhum ainda"}
                      </p>
                    </Button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {sharedModals}
    </div>
  );
}
