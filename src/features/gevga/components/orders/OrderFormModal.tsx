import { optionalField, omitFields } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useEffect, useMemo, useState } from "react";
import { Check, Edit3, Package, PenLine, Plus, Search, Trash2, UserPlus, X } from "lucide-react";
import { Modal } from "../ui/Modal";
import {
  CustomerItem,
  ManualOrderStatus,
  OrderItem,
  OrderProductItem,
  ProductItem,
} from "../../types";
import { getTodayISO } from "../../utils/format";
import { addDaysISO } from "../../utils/orders";

interface OrderFormModalProps {
  open: boolean;
  onClose: () => void;
  editingOrder: OrderItem | null;
  preselectedCustomer: CustomerItem | null;
  customers: CustomerItem[];
  customerOrderCounts: Record<string, number>;
  products: ProductItem[];
  onSaveCustomer: (data: Omit<CustomerItem, "id" | "createdAt">, editId?: string) => CustomerItem;
  onSaveOrder: (payload: Omit<OrderItem, "id" | "orderNumber">, editOrderId?: string) => void;
}

export function OrderFormModal({
  open,
  onClose,
  editingOrder,
  preselectedCustomer,
  customers,
  customerOrderCounts,
  products,
  onSaveCustomer,
  onSaveOrder,
}: OrderFormModalProps) {
  // 1. Customer state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [creatingNewCustomer, setCreatingNewCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [newCustomerNotes, setNewCustomerNotes] = useState("");
  const [customerError, setCustomerError] = useState("");

  // 2. Order Products state
  const [items, setItems] = useState<OrderProductItem[]>([]);
  const [composerOpen, setComposerOpen] = useState(true);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [draftOrigin, setDraftOrigin] = useState<"catalog" | "manual">("catalog");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [draftProductId, setDraftProductId] = useState<string>("");
  const [draftProductName, setDraftProductName] = useState("");
  const [draftQuantity, setDraftQuantity] = useState("1");
  const [itemsError, setItemsError] = useState("");
  const [confirmRemoveItemId, setConfirmRemoveItemId] = useState<string | null>(null);

  // 3. Total value, dates, status, notes
  const [totalValue, setTotalValue] = useState("");
  const [orderDate, setOrderDate] = useState(getTodayISO());
  const [deliveryDate, setDeliveryDate] = useState(addDaysISO(getTodayISO(), 4));
  const [manualStatus, setManualStatus] = useState<ManualOrderStatus>("Pendente");
  const [notes, setNotes] = useState("");

  const resetComposer = (keepOpen: boolean) => {
    const defaultProd = products[0];
    setComposerOpen(keepOpen);
    setEditingItemId(null);
    setDraftOrigin("catalog");
    setCatalogSearch("");
    setDraftProductId(defaultProd?.id || "");
    setDraftProductName(defaultProd?.name || "");
    setDraftQuantity("1");
    setItemsError("");
  };

  useEffect(() => {
    if (!open) return;
    const today = getTodayISO();
    setConfirmRemoveItemId(null);

    if (editingOrder) {
      setSelectedCustomerId(editingOrder.customerId);
      setCustomerQuery("");
      setCreatingNewCustomer(false);
      setCustomerDropdownOpen(false);
      setCustomerError("");

      setItems(editingOrder.items.map((item) => ({ ...item })));
      resetComposer(editingOrder.items.length === 0);

      setTotalValue(editingOrder.totalValue.toFixed(2));
      setOrderDate(editingOrder.date);
      setDeliveryDate(editingOrder.deliveryDate);
      setManualStatus(editingOrder.status);
      setNotes(editingOrder.notes || "");
      return;
    }

    // Creating new order
    if (preselectedCustomer) {
      setSelectedCustomerId(preselectedCustomer.id);
    } else {
      setSelectedCustomerId("");
    }
    setCustomerQuery("");
    setCustomerDropdownOpen(false);
    setCreatingNewCustomer(false);
    setNewCustomerName("");
    setNewCustomerPhone("");
    setNewCustomerNotes("");
    setCustomerError("");

    setItems([]);
    resetComposer(true);

    setTotalValue("");
    setOrderDate(today);
    setDeliveryDate(addDaysISO(today, 4));
    setManualStatus("Pendente");
    setNotes("");
  }, [open, editingOrder, preselectedCustomer, products]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId],
  );

  const matchingCustomers = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    const digits = customerQuery.replace(/\D/g, "");
    if (!q) return customers.slice(0, 6);
    return customers.filter((c) => {
      const cDigits = c.phone.replace(/\D/g, "");
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (digits.length >= 2 && cDigits.includes(digits))
      );
    });
  }, [customers, customerQuery]);

  const filteredCatalogProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.material || "").toLowerCase().includes(q),
    );
  }, [products, catalogSearch]);

  const totalUnits = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);

  const handleStartNewCustomer = () => {
    setCreatingNewCustomer(true);
    setCustomerDropdownOpen(false);
    setSelectedCustomerId("");
    setCustomerError("");
    if (customerQuery.trim()) {
      const hasDigits = /\d{4,}/.test(customerQuery);
      if (hasDigits) {
        setNewCustomerPhone(customerQuery.trim());
        setNewCustomerName("");
      } else {
        setNewCustomerName(customerQuery.trim());
        setNewCustomerPhone("");
      }
    }
  };

  const handleSwitchDraftOrigin = (mode: "catalog" | "manual") => {
    setDraftOrigin(mode);
    setItemsError("");
    if (mode === "catalog") {
      const found = products.find((p) => p.id === draftProductId) || products[0];
      if (found) {
        setDraftProductId(found.id);
        setDraftProductName(found.name);
      }
    } else {
      setDraftProductId("");
      if (products.some((p) => p.name === draftProductName)) {
        setDraftProductName("");
      }
    }
  };

  const handleSelectCatalogProduct = (prod: ProductItem) => {
    setDraftProductId(prod.id);
    setDraftProductName(prod.name);
    setItemsError("");
  };

  const handleConfirmDraftItem = () => {
    const trimmedName = draftProductName.trim();
    if (!trimmedName) {
      setItemsError(
        draftOrigin === "catalog"
          ? "Selecione um produto do catálogo."
          : "Digite o nome do produto manual.",
      );
      return;
    }

    const parsedQty = Math.max(1, Math.round(Number(draftQuantity) || 1));

    if (editingItemId) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingItemId
            ? {
                ...omitFields(item, "productId"),
                ...optionalField(
                  "productId",
                  draftOrigin === "catalog" ? draftProductId || undefined : undefined,
                ),
                productName: trimmedName,
                origin: draftOrigin,
                quantity: parsedQty,
              }
            : item,
        ),
      );
    } else {
      const newItem: OrderProductItem = {
        id: `oi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...optionalField(
          "productId",
          draftOrigin === "catalog" ? draftProductId || undefined : undefined,
        ),
        productName: trimmedName,
        origin: draftOrigin,
        quantity: parsedQty,
      };
      setItems((prev) => [...prev, newItem]);
    }

    resetComposer(false);
  };

  const handleOpenAddProduct = () => {
    resetComposer(true);
  };

  const handleEditItem = (item: OrderProductItem) => {
    setComposerOpen(true);
    setEditingItemId(item.id);
    setDraftOrigin(item.origin);
    setCatalogSearch("");
    setDraftProductId(item.productId || "");
    setDraftProductName(item.productName);
    setDraftQuantity(String(item.quantity));
    setItemsError("");
  };

  const handleRemoveItem = (itemId: string) => {
    setItems((prev) => {
      const next = prev.filter((item) => item.id !== itemId);
      if (next.length === 0) {
        setComposerOpen(true);
      }
      return next;
    });
    if (editingItemId === itemId) {
      setEditingItemId(null);
    }
  };

  const handleItemQuantityChange = (itemId: string, rawValue: string) => {
    const parsed = Math.max(1, Math.round(Number(rawValue) || 1));
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, quantity: parsed } : item)),
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerError("");
    setItemsError("");

    let finalCustomer: CustomerItem | null = selectedCustomer;

    if (!finalCustomer) {
      if (!creatingNewCustomer) {
        setCustomerError('Selecione um cliente cadastrado ou clique em "Cadastrar novo cliente".');
        return;
      }
      const trimmedName = newCustomerName.trim();
      const trimmedPhone = newCustomerPhone.trim();
      if (!trimmedName || !trimmedPhone) {
        setCustomerError("Informe o nome e o telefone/WhatsApp do cliente.");
        return;
      }
      const normPhone = trimmedPhone.replace(/\D/g, "");
      const duplicate = customers.find(
        (c) =>
          c.name.trim().toLowerCase() === trimmedName.toLowerCase() ||
          (normPhone.length >= 8 && c.phone.replace(/\D/g, "") === normPhone),
      );
      if (duplicate) {
        finalCustomer = duplicate;
      } else {
        finalCustomer = onSaveCustomer({
          name: trimmedName,
          phone: trimmedPhone,
          ...optionalField("notes", newCustomerNotes.trim() || undefined),
        });
      }
    }

    let finalItems = [...items];
    if (finalItems.length === 0 && composerOpen && draftProductName.trim()) {
      finalItems = [
        {
          id: `oi-${Date.now()}`,
          ...optionalField(
            "productId",
            draftOrigin === "catalog" ? draftProductId || undefined : undefined,
          ),
          productName: draftProductName.trim(),
          origin: draftOrigin,
          quantity: Math.max(1, Math.round(Number(draftQuantity) || 1)),
        },
      ];
    }

    if (finalItems.length === 0) {
      setItemsError("Adicione pelo menos um produto ao pedido.");
      setComposerOpen(true);
      return;
    }

    const parsedTotal = Math.max(0, Number(totalValue.replace(",", ".")) || 0);

    onSaveOrder(
      {
        customerId: finalCustomer.id,
        customerName: finalCustomer.name,
        items: finalItems,
        totalValue: parsedTotal,
        date: orderDate,
        deliveryDate,
        status: editingOrder ? manualStatus : "Pendente",
        ...optionalField(
          "completedDate",
          editingOrder && manualStatus === "Concluído"
            ? editingOrder.completedDate || getTodayISO()
            : undefined,
        ),
        ...optionalField("notes", notes.trim() || undefined),
      },
      editingOrder?.id,
    );

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingOrder ? `Editar pedido ${editingOrder.orderNumber}` : "Novo pedido"}
      subtitle={
        editingOrder
          ? "Ajuste cliente, produtos, quantidades, valor total ou data prevista de entrega"
          : "Vincule um cliente, adicione os produtos do pedido e informe o valor total combinado"
      }
      maxWidthClass="sm:max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* 1. CLIENTE */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-800">1. Cliente</label>

          {selectedCustomer ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {selectedCustomer.name}
                </p>
                <p className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                  {selectedCustomer.phone} · {customerOrderCounts[selectedCustomer.id] || 0}{" "}
                  pedido(s) anteriores
                </p>
              </div>
              {!editingOrder && (
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={() => {
                    setSelectedCustomerId("");
                    setCustomerQuery("");
                    setCustomerDropdownOpen(true);
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                >
                  Trocar
                </Button>
              )}
            </div>
          ) : creatingNewCustomer ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                  Novo cadastro de cliente
                </span>
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={() => {
                    setCreatingNewCustomer(false);
                    setCustomerError("");
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Voltar à busca
                </Button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Nome completo ou empresa
                  </label>
                  <input
                    type="text"
                    required
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    placeholder="Ex.: Mariana Souza"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    required
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    placeholder="Ex.: (41) 99999-0000"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Observações do cliente (opcional)
                  </label>
                  <input
                    type="text"
                    value={newCustomerNotes}
                    onChange={(e) => setNewCustomerNotes(e.target.value)}
                    placeholder="Preferência de entrega, acabamento..."
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="relative">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={customerQuery}
                  onFocus={() => setCustomerDropdownOpen(true)}
                  onChange={(e) => {
                    setCustomerQuery(e.target.value);
                    setCustomerDropdownOpen(true);
                    setCustomerError("");
                  }}
                  placeholder="Digite o nome ou telefone do cliente..."
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {customerDropdownOpen && (
                <div className="mt-1.5 rounded-xl border border-slate-200 bg-white shadow-md overflow-hidden divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={handleStartNewCustomer}
                    className="sticky top-0 z-10 w-full text-left px-3.5 py-2.5 bg-blue-50/95 hover:bg-blue-100/90 text-blue-700 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer backdrop-blur-xs"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span>
                      {customerQuery.trim()
                        ? `Cadastrar novo cliente "${customerQuery.trim()}"`
                        : "Cadastrar novo cliente"}
                    </span>
                  </Button>

                  {matchingCustomers.length === 0 ? (
                    <div className="px-3.5 py-3 text-xs text-slate-500">
                      Nenhum cliente encontrado. Clique acima para cadastrar.
                    </div>
                  ) : (
                    matchingCustomers.map((c) => (
                      <Button
                        variant="migration"
                        size="migration"
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSelectedCustomerId(c.id);
                          setCustomerDropdownOpen(false);
                          setCustomerError("");
                        }}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-blue-50/60 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{c.name}</p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">{c.phone}</p>
                        </div>
                        <span className="text-xs text-slate-400 shrink-0">
                          {customerOrderCounts[c.id] || 0} pedido(s)
                        </span>
                      </Button>
                    ))
                  )}
                </div>
              )}

              {!customerDropdownOpen && (
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={handleStartNewCustomer}
                  className="mt-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Cadastrar novo cliente</span>
                </Button>
              )}
            </div>
          )}

          {customerError && <p className="text-xs text-rose-600 font-medium">{customerError}</p>}
        </div>

        {/* 2 & 3. PRODUTOS DO PEDIDO + QUANTIDADE DE CADA PRODUTO */}
        <div className="space-y-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-800">
                2. Produtos do pedido
              </label>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {items.length > 0
                  ? `${items.length} produto(s) adicionado(s) · ${totalUnits} unidade(s) no total`
                  : "Adicione produtos do catálogo ou peças manuais com suas quantidades"}
              </p>
            </div>

            {!composerOpen && (
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={handleOpenAddProduct}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar produto</span>
              </Button>
            )}
          </div>

          {/* Lista dos produtos adicionados (Desktop e Mobile em cards limpos) */}
          {items.length > 0 && (
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    editingItemId === item.id
                      ? "border-blue-400 bg-blue-50/30"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900">
                        <span className="text-xs font-mono text-slate-400 mr-1.5">#{idx + 1}</span>
                        {item.productName}
                      </p>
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

                    <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor={`qty-${item.id}`}
                          className="text-xs font-medium text-slate-600"
                        >
                          Qtd.
                        </label>
                        <input
                          id={`qty-${item.id}`}
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleItemQuantityChange(item.id, e.target.value)}
                          className="w-20 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-200 font-mono text-sm text-center text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => handleEditItem(item)}
                          aria-label={`Editar produto ${item.productName}`}
                          title="Editar produto"
                          className="min-h-[38px] min-w-[38px] p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => setConfirmRemoveItemId(item.id)}
                          aria-label={`Remover produto ${item.productName}`}
                          title="Remover produto"
                          className="min-h-[38px] min-w-[38px] p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {confirmRemoveItemId === item.id && (
                    <div className="mt-2.5 pt-2.5 border-t border-rose-200/80 bg-rose-50/60 -mx-3 -mb-3 px-3 pb-3 rounded-b-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs font-medium text-rose-700">
                        Remover &ldquo;{item.productName}&rdquo; deste pedido?
                      </span>
                      <div className="flex items-center justify-end gap-2 shrink-0">
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => setConfirmRemoveItemId(null)}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Cancelar
                        </Button>
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => {
                            handleRemoveItem(item.id);
                            setConfirmRemoveItemId(null);
                          }}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer"
                        >
                          Remover
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Compositor para adicionar ou editar um item do pedido */}
          {composerOpen && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  {editingItemId ? "Editar produto do pedido" : "Adicionar produto ao pedido"}
                </span>

                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={() => handleSwitchDraftOrigin("catalog")}
                    className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                      draftOrigin === "catalog"
                        ? "bg-white text-blue-700 shadow-xs font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Do catálogo</span>
                  </Button>
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={() => handleSwitchDraftOrigin("manual")}
                    className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                      draftOrigin === "manual"
                        ? "bg-white text-blue-700 shadow-xs font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>Produto manual</span>
                  </Button>
                </div>
              </div>

              {draftOrigin === "catalog" ? (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Filtrar produtos cadastrados..."
                      className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
                    {filteredCatalogProducts.length === 0 ? (
                      <div className="p-3 text-center space-y-1.5">
                        <p className="text-xs text-slate-500">
                          Nenhum produto encontrado no catálogo.
                        </p>
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => {
                            setDraftProductName(catalogSearch.trim());
                            setDraftOrigin("manual");
                            setDraftProductId("");
                          }}
                          className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                        >
                          Digitar como produto manual →
                        </Button>
                      </div>
                    ) : (
                      filteredCatalogProducts.map((p) => {
                        const active = draftProductId === p.id;
                        return (
                          <Button
                            variant="migration"
                            size="migration"
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectCatalogProduct(p)}
                            className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              active ? "bg-blue-50/70" : "hover:bg-slate-50"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate flex items-center gap-1.5">
                                {active && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                                <span className="truncate">{p.name}</span>
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                {p.material ? `${p.category} · ${p.material}` : p.category}
                              </p>
                            </div>
                          </Button>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={draftProductName}
                    onChange={(e) => {
                      setDraftProductName(e.target.value);
                      setItemsError("");
                    }}
                    placeholder="Ex.: Engrenagem personalizada Nylon 42 dentes"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <p className="text-[11px] text-slate-500">
                    Registrado apenas neste pedido, sem alterar o catálogo de Produtos.
                  </p>
                </div>
              )}

              {/* Quantidade do produto + botões de confirmar item */}
              <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3 items-end pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    3. Quantidade
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={draftQuantity}
                    onChange={(e) => setDraftQuantity(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                  {items.length > 0 && (
                    <Button
                      variant="migration"
                      size="migration"
                      type="button"
                      onClick={() => resetComposer(false)}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancelar
                    </Button>
                  )}
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={handleConfirmDraftItem}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {editingItemId
                        ? "Salvar alterações do item"
                        : items.length === 0
                          ? "Adicionar produto ao pedido"
                          : "Adicionar mais este produto"}
                    </span>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {itemsError && <p className="text-xs text-rose-600 font-medium">{itemsError}</p>}
        </div>

        {/* 4. VALOR TOTAL DO PEDIDO */}
        <div className="pt-2 border-t border-slate-100">
          <label className="block text-xs font-semibold text-slate-800 mb-1.5">
            4. Valor total do pedido (R$)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            placeholder="0,00"
            value={totalValue}
            onChange={(e) => setTotalValue(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Valor final combinado com o cliente para todo o pedido.
          </p>
        </div>

        {/* 5 & 6. DATA DO PEDIDO + DATA PREVISTA DE ENTREGA */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              5. Data do pedido
            </label>
            <input
              type="date"
              required
              value={orderDate}
              onChange={(e) => setOrderDate(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              6. Data prevista de entrega *
            </label>
            <input
              type="date"
              required
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* 7. STATUS INICIAL */}
        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1.5">
            {editingOrder ? "7. Status do pedido" : "7. Status inicial"}
          </label>
          {editingOrder ? (
            <select
              value={manualStatus}
              onChange={(e) => setManualStatus(e.target.value as ManualOrderStatus)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="Pendente">Pendente</option>
              <option value="Em produção">Em produção</option>
              <option value="Concluído">Concluído</option>
            </select>
          ) : (
            <div className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 flex items-center justify-between gap-2">
              <span className="font-medium">Pendente</span>
              <span className="text-xs text-slate-500">
                Definido automaticamente para novos pedidos
              </span>
            </div>
          )}
        </div>

        {/* 8. OBSERVAÇÕES */}
        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1.5">
            8. Observações
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Cor solicitada, acabamento, prazo combinado..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={onClose}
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
            {editingOrder ? "Salvar alterações" : "Criar pedido"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
