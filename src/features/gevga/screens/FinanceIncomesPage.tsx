import { optionalField } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
} from "lucide-react";
import { Modal } from "../components/ui/Modal";
import { CategoryManagerModal, getCategoryColor } from "../components/finance/CategoryManagerModal";
import { CategoryItem, CustomerItem, IncomeEntry, PaymentMethod } from "../types";
import { CustomerFormModal, type SaveCustomer } from '../components/finance/CustomerFormModal';
import { CustomerIncomeDirectory } from '../components/finance/CustomerIncomeDirectory';
import { monthKey } from "../utils/financial-analysis";
import { formatCurrency, formatDateBR, getTodayISO } from "../utils/format";

interface FinanceIncomesPageProps {
  incomes: IncomeEntry[];
  customers: CustomerItem[];
  onSaveCustomer: SaveCustomer;
  now: Date;
  categories: CategoryItem[];
  onUpdateCategories: (nextCategories: CategoryItem[]) => void;
  onAddIncome: (entry: Omit<IncomeEntry, "id">, origin?: { x: number; y: number }) => void;
  onUpdateIncome: (entry: IncomeEntry, origin?: { x: number; y: number }) => void;
  onDeleteIncome: (id: string) => void;
  onTogglePaid: (id: string, origin?: { x: number; y: number }) => void;
  onSaveCelebrate?: () => void;
  openModalSignal?: number;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  "Pix",
  "Cartão de Crédito",
  "Cartão de Débito",
  "Transferência",
  "Boleto Bancário",
  "Dinheiro",
];

function getEventOrigin(e: React.MouseEvent<HTMLElement>): { x: number; y: number } {
  const rect = e.currentTarget.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

export function FinanceIncomesPage({
  incomes,
  customers,
  onSaveCustomer,
  now,
  categories,
  onUpdateCategories,
  onAddIncome,
  onUpdateIncome,
  onDeleteIncome,
  onTogglePaid,
  onSaveCelebrate,
  openModalSignal,
}: FinanceIncomesPageProps) {
  const [activeTab, setActiveTab] = useState<'entradas' | 'clientes'>('entradas');
  const [profileId, setProfileId] = useState<string | null>(null);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerItem | null>(null);
  const [selectCreatedCustomer, setSelectCreatedCustomer] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const customerName = (entry: IncomeEntry) => customers.find(c => c.id === entry.customerId)?.name || entry.customerName || '';
  const openCustomerForm = (customer: CustomerItem | null, select = false) => {
    setEditingCustomer(customer); setSelectCreatedCustomer(select); setCustomerModalOpen(true);
  };
  const [search, setSearch] = useState("");
  const [periodFilter, setPeriodFilter] = useState<"todos" | "este-mes" | "mes-anterior">("todos");
  const [categoryFilter, setCategoryFilter] = useState<string>("todas");
  const [statusFilter, setStatusFilter] = useState<"todos" | "pagos" | "pendentes">("todos");
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<IncomeEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IncomeEntry | null>(null);

  // Form state
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(categories[0]?.name || "Venda de Produtos");
  const [date, setDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Pix");
  const [notes, setNotes] = useState("");
  const [isPaid, setIsPaid] = useState(true);
  const [paidDate, setPaidDate] = useState(getTodayISO());

  const openCreateModal = (forCustomer?: CustomerItem) => {
    const today = getTodayISO();
    setEditingEntry(null);
    setCustomerId(forCustomer?.id || "");
    setCustomerSearch("");
    setAmount("");
    setDescription("");
    setCategory(categories[0]?.name || "Venda de Produtos");
    setDate(today);
    setPaymentMethod("Pix");
    setNotes("");
    setIsPaid(true);
    setPaidDate(today);
    setModalOpen(true);
  };

  const openEditModal = (entry: IncomeEntry) => {
    setEditingEntry(entry);
    setCustomerId(entry.customerId || "");
    setCustomerSearch("");
    setAmount(String(entry.amount));
    setDescription(entry.description);
    setCategory(entry.category);
    setDate(entry.date);
    setPaymentMethod(entry.paymentMethod);
    setNotes(entry.notes || "");
    setIsPaid(entry.isPaid);
    setPaidDate(entry.paidDate || entry.date || getTodayISO());
    setModalOpen(true);
  };

  // Sync external quick-action trigger
  React.useEffect(() => {
    if (openModalSignal && openModalSignal > 0) {
      openCreateModal();
    }
  }, [openModalSignal]);

  const filtered = useMemo(() => {
    return incomes
      .filter((item) => {
        if (periodFilter === "este-mes" && !item.date.startsWith(monthKey(now))) return false;
        if (periodFilter === "mes-anterior" && !item.date.startsWith(monthKey(now, -1))) return false;
        if (categoryFilter !== "todas" && item.category !== categoryFilter) return false;
        if (statusFilter === "pagos" && !item.isPaid) return false;
        if (statusFilter === "pendentes" && item.isPaid) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            customerName(item).toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q) ||
            item.paymentMethod.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [incomes, periodFilter, categoryFilter, statusFilter, search, now, customers]);

  const totalFiltered = filtered.reduce((acc, item) => acc + item.amount, 0);
  const paidItems = filtered.filter((i) => i.isPaid);
  const pendingItems = filtered.filter((i) => !i.isPaid);
  const totalPaid = paidItems.reduce((acc, item) => acc + item.amount, 0);
  const totalPending = pendingItems.reduce((acc, item) => acc + item.amount, 0);

  const activeFilterCount =
    (periodFilter !== "todos" ? 1 : 0) +
    (categoryFilter !== "todas" ? 1 : 0) +
    (statusFilter !== "todos" ? 1 : 0);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsedAmount = Number(amount.replace(",", "."));
    if (!description.trim() || !parsedAmount || parsedAmount <= 0) return;

    const payload: Omit<IncomeEntry, "id"> = {
      description: description.trim(),
      category,
      amount: parsedAmount,
      date,
      paymentMethod,
      ...optionalField('customerId', customerId || undefined),
      ...optionalField('customerName', customerId ? customers.find(c => c.id === customerId)?.name : undefined),
      ...optionalField("notes", notes.trim() || undefined),
      isPaid,
      ...optionalField("paidDate", isPaid ? paidDate || date : undefined),
    };

    if (editingEntry) {
      onUpdateIncome({ ...payload, id: editingEntry.id });
    } else {
      onAddIncome(payload);
    }

    setModalOpen(false);
    setEditingEntry(null);
  };

  return (
    <div className="space-y-3.5 sm:space-y-5">
      <div role="tablist" aria-label="Seções de Entradas e Clientes" className="surface-card rounded-xl border p-2 flex gap-2">
        <Button type="button" role="tab" aria-selected={activeTab === 'entradas'} variant="migration" size="migration" onClick={() => setActiveTab('entradas')} className={`min-h-[44px] px-4 rounded-xl ${activeTab === 'entradas' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Entradas ({incomes.length})</Button>
        <Button type="button" role="tab" aria-selected={activeTab === 'clientes'} variant="migration" size="migration" onClick={() => setActiveTab('clientes')} className={`min-h-[44px] px-4 rounded-xl ${activeTab === 'clientes' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Clientes ({customers.length})</Button>
      </div>
      {activeTab === 'clientes' && <CustomerIncomeDirectory customers={customers} incomes={incomes} selectedId={profileId} onSelect={setProfileId}
        onCreate={() => openCustomerForm(null)} onEditCustomer={c => openCustomerForm(c)}
        onNewIncome={c => openCreateModal(c)} onEditIncome={openEditModal} onDeleteIncome={setDeleteTarget} onTogglePaid={onTogglePaid} />}
      <div hidden={activeTab !== 'entradas'} className="space-y-3.5 sm:space-y-5">
      {/* Top 3 Indicators (Standardized with Saídas) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 items-stretch">
        <div className="col-span-2 sm:col-span-1 surface-kpi rounded-xl p-3.5 sm:p-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Total de entradas no período</p>
            <p className="mt-1 sm:mt-2 text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900">
              {formatCurrency(totalFiltered)}
            </p>
            <p className="mt-1 sm:mt-1.5 text-xs text-slate-500">
              {paidItems.length} pago(s) · {pendingItems.length} pendente(s)
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl icon-pedestal icon-pedestal-emerald flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <Button
          variant="migration"
          size="migration"
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === "pagos" ? "todos" : "pagos"))}
          className={`h-full text-left rounded-xl p-3 sm:p-5 surface-kpi surface-kpi-interactive flex items-start justify-between gap-2 sm:gap-3 cursor-pointer min-w-0 ${
            statusFilter === "pagos" ? "surface-kpi-selected" : ""
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 leading-snug">
              Entradas recebidas
            </p>
            <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-mono tabular-nums font-bold text-emerald-700 truncate">
              {formatCurrency(totalPaid)}
            </p>
            <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-xs text-slate-500 leading-tight">
              {paidItems.length} {paidItems.length === 1 ? "lançamento pago" : "lançamentos pagos"}
            </p>
          </div>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl icon-pedestal icon-pedestal-emerald flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </Button>

        <Button
          variant="migration"
          size="migration"
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === "pendentes" ? "todos" : "pendentes"))}
          className={`h-full text-left rounded-xl p-3 sm:p-5 surface-kpi surface-kpi-interactive flex items-start justify-between gap-2 sm:gap-3 cursor-pointer min-w-0 ${
            statusFilter === "pendentes" ? "surface-kpi-selected" : ""
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 leading-snug">
              Entradas pendentes
            </p>
            <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-mono tabular-nums font-bold text-amber-700 truncate">
              {formatCurrency(totalPending)}
            </p>
            <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-xs text-slate-500 leading-tight">
              {pendingItems.length}{" "}
              {pendingItems.length === 1 ? "lançamento pendente" : "lançamentos pendentes"}
            </p>
          </div>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl icon-pedestal icon-pedestal-amber flex items-center justify-center shrink-0">
            <Clock className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </Button>
      </div>

      {/* Toolbar & Filters */}
      <div className="surface-card rounded-xl border p-3 sm:p-4 space-y-2.5 sm:space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar entrada por descrição, categoria ou cliente..."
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
                mobileFiltersOpen || activeFilterCount > 0
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-semibold inline-flex items-center justify-center leading-none">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </div>

          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => openCreateModal()}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova entrada</span>
          </Button>
        </div>

        {/* Mobile Collapsible Filters */}
        {mobileFiltersOpen && (
          <div className="md:hidden rounded-xl surface-recessed p-2.5 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={periodFilter}
                onChange={(e) =>
                  setPeriodFilter(e.target.value as "todos" | "este-mes" | "mes-anterior")
                }
                aria-label="Filtrar por período"
                className="min-h-[40px] w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="todos">Todos os períodos</option>
                <option value="este-mes">Este mês</option>
                <option value="mes-anterior">Mês anterior</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filtrar por categoria"
                className="min-h-[40px] w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="todas">Todas as categorias</option>
                {categories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "todos" | "pagos" | "pendentes")}
                aria-label="Filtrar por status de pagamento"
                className="min-h-[40px] w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="todos">Todos os status</option>
                <option value="pagos">Pagos / recebidos</option>
                <option value="pendentes">Pendentes</option>
              </select>

              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setCategoriesOpen(true)}
                className="min-h-[40px] w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Tag className="w-3.5 h-3.5 text-blue-600" />
                <span>Categorias ({categories.length})</span>
              </Button>
            </div>

            {activeFilterCount > 0 && (
              <div className="flex justify-end">
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={() => {
                    setPeriodFilter("todos");
                    setCategoryFilter("todas");
                    setStatusFilter("todos");
                  }}
                  className="text-xs font-medium text-blue-600 hover:underline px-1 py-0.5 cursor-pointer"
                >
                  Limpar filtros
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="hidden md:flex flex-wrap items-center gap-2 pt-0.5 sm:pt-1">
          <select
            value={periodFilter}
            onChange={(e) =>
              setPeriodFilter(e.target.value as "todos" | "este-mes" | "mes-anterior")
            }
            aria-label="Filtrar por período"
            className="min-h-[40px] w-auto px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="todos">Todos os períodos</option>
            <option value="este-mes">Este mês</option>
            <option value="mes-anterior">Mês anterior</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrar por categoria"
            className="min-h-[40px] w-auto px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="todas">Todas as categorias</option>
            {categories.map((cat) => (
              <option key={cat.name} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "todos" | "pagos" | "pendentes")}
            aria-label="Filtrar por status de pagamento"
            className="min-h-[40px] w-auto px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="todos">Todos os status</option>
            <option value="pagos">Pagos / recebidos</option>
            <option value="pendentes">Pendentes</option>
          </select>

          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => setCategoriesOpen(true)}
            className="min-h-[40px] w-auto px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Tag className="w-3.5 h-3.5 text-blue-600" />
            <span>Categorias ({categories.length})</span>
          </Button>
        </div>
      </div>

      {/* Desktop Table & Mobile Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-8 text-center">
          <p className="text-sm text-slate-500">
            Nenhuma entrada encontrada com os filtros atuais.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden md:block surface-card rounded-xl border overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-500">
                Listagem geral de entradas financeiras (vendas, encomendas e serviços)
              </span>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                {formatCurrency(totalFiltered)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                    <th className="py-3 px-5">Data</th>
                    <th className="py-3 px-4">Descrição</th>
                    <th className="py-3 px-4">Categoria</th>
                    <th className="py-3 px-4">Recebimento</th>
                    <th className="py-3 px-4">Pagamento</th>
                    <th className="py-3 px-4 text-right">Valor</th>
                    <th className="py-3 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((item) => (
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
                          <span className="text-[11px] text-amber-700 block mt-0.5">
                            Aguardando
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900">{item.description}</p>
                        {customerName(item) && <Button type="button" variant="migration" size="migration" onClick={() => { setProfileId(item.customerId || null); setActiveTab('clientes'); }} className="text-xs text-blue-600 mt-1">Cliente: {customerName(item)}</Button>}
                        {item.notes && (
                          <p className="text-xs text-slate-400 mt-0.5">{item.notes}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: getCategoryColor(item.category, categories) }}
                            aria-hidden="true"
                          />
                          <span>{item.category}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {item.paymentMethod}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={(e) => onTogglePaid(item.id, getEventOrigin(e))}
                          aria-label={
                            item.isPaid
                              ? `Pago em ${formatDateBR(item.paidDate || item.date)} — clique para marcar como pendente`
                              : `Marcar ${item.description} como pago`
                          }
                          className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                            item.isPaid
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80"
                              : "bg-blue-600 text-white hover:bg-blue-700"
                          }`}
                        >
                          {item.isPaid ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Pago</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>Marcar pago</span>
                            </>
                          )}
                        </Button>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                        +{formatCurrency(item.amount)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={() => openEditModal(item)}
                            aria-label={`Editar ${item.description}`}
                            title="Editar entrada"
                            className="min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Excluir ${item.description}`}
                            title="Excluir entrada"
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
          </div>

          <div className="md:hidden space-y-2.5">
            <div className="surface-card rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-500">
                {filtered.length} {filtered.length === 1 ? "entrada exibida" : "entradas exibidas"}
              </span>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                {formatCurrency(totalFiltered)}
              </span>
            </div>

            {filtered.map((item) => (
              <article
                key={item.id}
                className="surface-card surface-card-interactive rounded-xl border p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {item.description}
                  </p>
                  <span className="text-sm font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                    +{formatCurrency(item.amount)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: getCategoryColor(item.category, categories) }}
                    aria-hidden="true"
                  />
                  <span>
                    {item.category} · {item.paymentMethod} · Data: {formatDateBR(item.date)}
                  </span>
                </p>
                <p
                  className={`text-xs font-medium ${
                    item.isPaid ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {item.isPaid && item.paidDate
                    ? `Pago em ${formatDateBR(item.paidDate)}`
                    : "Pagamento pendente"}
                </p>
                {customerName(item) && <Button type="button" variant="migration" size="migration" onClick={() => { setProfileId(item.customerId || null); setActiveTab('clientes'); }} className="text-xs text-blue-600">Cliente: {customerName(item)}</Button>}
                {item.notes && <p className="text-xs text-slate-400">{item.notes}</p>}

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={(e) => onTogglePaid(item.id, getEventOrigin(e))}
                    className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      item.isPaid
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                        : "bg-blue-600 text-white hover:bg-blue-700"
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
                      onClick={() => openEditModal(item)}
                      aria-label={`Editar ${item.description}`}
                      className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </Button>
                    <Button
                      variant="migration"
                      size="migration"
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Excluir ${item.description}`}
                      className="min-h-[42px] min-w-[42px] p-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      </div>
      <CustomerFormModal open={customerModalOpen} editingCustomer={editingCustomer} customers={customers} onClose={() => setCustomerModalOpen(false)} onSaveCustomer={onSaveCustomer} onSaved={c => { if (selectCreatedCustomer) { setCustomerId(c.id); setCustomerSearch(''); } }} />
      {/* Modal / Bottom Sheet: Nova ou Editar entrada */}
      <Modal
        open={modalOpen && !customerModalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingEntry(null);
        }}
        title={editingEntry ? "Editar entrada" : "Nova entrada"}
        subtitle={
          editingEntry
            ? "Atualize os dados, status de recebimento ou data desta entrada"
            : "Cadastre uma receita de venda, encomenda ou serviço 3D"
        }
      >
        <form id="income-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="income-customer" className="block text-xs font-medium text-slate-700">Cliente (opcional)</label>
            <input aria-label="Pesquisar cliente para entrada" placeholder="Pesquisar cliente por nome ou telefone..." value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border text-sm" />
            <select id="income-customer" value={customerId} onChange={e => setCustomerId(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border bg-white text-sm">
              <option value="">Sem cliente</option>
              {customers.filter(c => c.id === customerId || `${c.name} ${c.phone}`.toLowerCase().includes(customerSearch.toLowerCase())).sort((a,b) => a.name.localeCompare(b.name)).map(c => <option key={c.id} value={c.id}>{c.name} · {c.phone}</option>)}
            </select>
            <Button type="button" variant="migration" size="migration" onClick={() => openCustomerForm(null, true)} className="min-h-[44px] text-sm text-blue-600">+ Novo cliente</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="income-amount" className="block text-xs font-medium text-slate-700 mb-1.5">Valor (R$)</label>
              <input
                id="income-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Data de lançamento
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="income-description" className="block text-xs font-medium text-slate-700 mb-1.5">Descrição</label>
            <input
              id="income-description"
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Pedido #1055 — 4x Suporte de Headphone"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {categories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Forma de recebimento
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-3 bg-slate-50/50">
            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isPaid}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setIsPaid(checked);
                  if (checked && !paidDate) {
                    setPaidDate(getTodayISO());
                  }
                }}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Já foi pago / recebido</span>
            </label>

            {isPaid && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Data do pagamento
                </label>
                <input
                  type="date"
                  required
                  value={paidDate}
                  onChange={(e) => setPaidDate(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Observações</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Informações adicionais sobre o recebimento..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => {
                setModalOpen(false);
                setEditingEntry(null);
              }}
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
              {editingEntry ? "Salvar alterações" : "Salvar entrada"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Confirmar exclusão */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Excluir entrada"
        subtitle="Esta ação remove o lançamento da listagem atual"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
              <p className="text-sm font-medium text-slate-900">{deleteTarget.description}</p>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {formatCurrency(deleteTarget.amount)} · {formatDateBR(deleteTarget.date)}
              </p>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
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
                  onDeleteIncome(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium cursor-pointer"
              >
                Excluir entrada
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Gerenciar categorias de entrada */}
      <CategoryManagerModal
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
        title="Categorias de entrada"
        subtitle="Crie categorias e escolha cores para diferenciar suas entradas"
        placeholder="Nova categoria de entrada..."
        categories={categories}
        onUpdateCategories={onUpdateCategories}
        {...optionalField("onSaveCelebrate", onSaveCelebrate)}
        onRemoveCategory={(removedName, remaining) => {
          if (categoryFilter === removedName) {
            setCategoryFilter("todas");
          }
          if (category === removedName) {
            setCategory(remaining[0]?.name || "Outros");
          }
        }}
      />
    </div>
  );
}
