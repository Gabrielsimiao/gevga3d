import { optionalField, omitFields } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useMemo, useState } from "react";
import {
  Archive,
  ArrowDownLeft,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  Eye,
  History,
  Layers,
  PauseCircle,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Modal } from "../components/ui/Modal";
import { ActiveStatusLabel } from "../components/ui/StatusText";
import { RecurringExpenseDetail } from "../components/finance/RecurringExpenseDetail";
import { RegisterPaymentModal } from "../components/finance/RegisterPaymentModal";
import { SupplierSelector } from "../components/finance/SupplierSelector";
import { SupplierFormModal } from "../components/finance/SupplierFormModal";
import { SupplierProfileView } from "../components/finance/SupplierProfileView";
import { CategoryManagerModal, getCategoryColor } from "../components/finance/CategoryManagerModal";
import {
  CategoryItem,
  ExpenseEntry,
  FrequencyType,
  PaymentMethod,
  RegisteredExpense,
  RegisteredExpensePayment,
  SupplierItem,
} from "../types";
import { monthKey, matchesPeriod as matchFinancialPeriod } from "../utils/financial-analysis";
import { formatCurrency, formatDateBR, formatPercentDelta, getTodayISO } from "../utils/format";

interface FinanceExpensesPageProps {
  expenses: ExpenseEntry[];
  now: Date;
  registeredExpenses: RegisteredExpense[];
  suppliers: SupplierItem[];
  categories: CategoryItem[];
  onUpdateCategories: (nextCategories: CategoryItem[]) => void;
  onSaveSupplier: (data: Omit<SupplierItem, "id" | "createdAt">, editId?: string) => SupplierItem;
  onToggleSupplierStatus: (supplierId: string) => void;
  onAddExpense: (entry: Omit<ExpenseEntry, "id">, origin?: { x: number; y: number }) => void;
  onUpdateExpense: (entry: ExpenseEntry, origin?: { x: number; y: number }) => void;
  onDeleteExpense: (id: string) => void;
  onToggleExpensePaid: (id: string, origin?: { x: number; y: number }) => void;
  onSaveExpenseTemplate: (
    expense: Omit<RegisteredExpense, "id" | "history">,
    editId?: string,
  ) => void;
  onRegisterPayment: (
    expenseId: string,
    payment: Omit<RegisteredExpensePayment, "id">,
    updatedReferenceAmount?: number,
  ) => void;
  onToggleArchiveExpense: (expenseId: string) => void;
  onUpdateReferenceAmount: (expenseId: string, nextAmount: number) => void;
  onSaveCelebrate?: () => void;
  openModalSignal?: number;
}

type SaidasTab = "todas" | "recorrentes" | "historico" | "fornecedores";

const PAYMENT_METHODS: PaymentMethod[] = [
  "Pix",
  "Cartão de Crédito",
  "Cartão de Débito",
  "Boleto Bancário",
  "Transferência",
  "Dinheiro",
];


function getEventOrigin(e: React.MouseEvent<HTMLElement>): { x: number; y: number } {
  const rect = e.currentTarget.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

export function FinanceExpensesPage({
  expenses,
  now,
  registeredExpenses,
  suppliers,
  categories,
  onUpdateCategories,
  onSaveSupplier,
  onToggleSupplierStatus,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onToggleExpensePaid,
  onSaveExpenseTemplate,
  onRegisterPayment,
  onToggleArchiveExpense,
  onUpdateReferenceAmount,
  onSaveCelebrate,
  openModalSignal,
}: FinanceExpensesPageProps) {
  const PERIOD_OPTIONS = useMemo(() => [
    ...Array.from({length: 4}, (_, offset) => {
      const value = monthKey(now, -offset);
      return {value, label: new Intl.DateTimeFormat('pt-BR', {month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${value}-01T00:00:00Z`))};
    }),
    {value:'ultimos-3-meses',label:'Últimos 3 meses'},
    {value:'todos',label:'Todos os períodos'},
  ], [now]);
  const [activeTab, setActiveTab] = useState<SaidasTab>("todas");
  const [periodFilter, setPeriodFilter] = useState<string>(monthKey(now));
  const [categoryFilter, setCategoryFilter] = useState<string>("todas");
  const [statusFilter, setStatusFilter] = useState<"todos" | "pagos" | "pendentes">("todos");
  const [supplierStatusFilter, setSupplierStatusFilter] = useState<"todos" | "Ativo" | "Inativo">(
    "todos",
  );
  const [search, setSearch] = useState("");
  const [templateStatusFilter, setTemplateStatusFilter] = useState<
    "todas" | "Ativa" | "Inativa" | "Arquivada"
  >("Ativa");
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    activeTab === "fornecedores"
      ? supplierStatusFilter !== "todos"
        ? 1
        : 0
      : (periodFilter !== monthKey(now) ? 1 : 0) +
        (categoryFilter !== "todas" ? 1 : 0) +
        (activeTab !== "recorrentes" && statusFilter !== "todos" ? 1 : 0);

  // Detail View state
  const [detailExpenseId, setDetailExpenseId] = useState<string | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);

  // Modals
  const [newExpenseOpen, setNewExpenseOpen] = useState(false);
  const [expenseModalResetKey, setExpenseModalResetKey] = useState(0);
  const [editingExpense, setEditingExpense] = useState<ExpenseEntry | null>(null);
  const [deleteExpenseTarget, setDeleteExpenseTarget] = useState<ExpenseEntry | null>(null);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | undefined>(undefined);
  const [payTarget, setPayTarget] = useState<RegisteredExpense | null>(null);
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierItem | null>(null);
  const [toggleSupplierStatusTarget, setToggleSupplierStatusTarget] = useState<SupplierItem | null>(
    null,
  );

  // Direct Expense Form (Create & Edit)
  const [expAmount, setExpAmount] = useState("");
  const [expDescription, setExpDescription] = useState("");
  const [expCategory, setExpCategory] = useState(categories[0]?.name || "Filamentos");
  const [expDate, setExpDate] = useState(getTodayISO());
  const [expSupplierId, setExpSupplierId] = useState("");
  const [expSupplier, setExpSupplier] = useState("");
  const [expMethod, setExpMethod] = useState<PaymentMethod>("Pix");
  const [expNotes, setExpNotes] = useState("");
  const [expLinkedTemplateId, setExpLinkedTemplateId] = useState<string>("");
  const [expIsPaid, setExpIsPaid] = useState(true);
  const [expPaidDate, setExpPaidDate] = useState(getTodayISO());

  const resolveSupplierByNameOrId = (supplierId?: string, supplierName?: string) => {
    if (supplierId) {
      const byId = suppliers.find((s) => s.id === supplierId);
      if (byId) return byId;
    }
    if (supplierName?.trim()) {
      const norm = supplierName.trim().toLowerCase();
      return suppliers.find((s) => s.name.trim().toLowerCase() === norm) || null;
    }
    return null;
  };

  const openCreateExpenseModal = (forSupplier?: SupplierItem) => {
    const today = getTodayISO();
    setEditingExpense(null);
    setExpAmount("");
    setExpDescription("");
    setExpCategory(categories[0]?.name || "Filamentos");
    setExpDate(today);
    setExpSupplierId(forSupplier?.id || "");
    setExpSupplier(forSupplier?.name || "");
    setExpMethod("Pix");
    setExpNotes("");
    setExpLinkedTemplateId("");
    setExpIsPaid(true);
    setExpPaidDate(today);
    setExpenseModalResetKey((k) => k + 1);
    setNewExpenseOpen(true);
  };

  const openEditExpenseModal = (item: ExpenseEntry) => {
    const matched = resolveSupplierByNameOrId(item.supplierId, item.supplier);
    setEditingExpense(item);
    setExpAmount(String(item.amount));
    setExpDescription(item.description);
    setExpCategory(item.category);
    setExpDate(item.date);
    setExpSupplierId(matched?.id || item.supplierId || "");
    setExpSupplier(matched?.name || item.supplier || "");
    setExpMethod(item.paymentMethod);
    setExpNotes(item.notes || "");
    setExpLinkedTemplateId(item.registeredExpenseId || "");
    setExpIsPaid(item.isPaid);
    setExpPaidDate(item.paidDate || item.date || getTodayISO());
    setExpenseModalResetKey((k) => k + 1);
    setNewExpenseOpen(true);
  };

  React.useEffect(() => {
    if (openModalSignal && openModalSignal > 0) {
      openCreateExpenseModal();
    }
  }, [openModalSignal]);

  // Recurring Expense Template Form
  const [tplName, setTplName] = useState("");
  const [tplCategory, setTplCategory] = useState(categories[0]?.name || "Energia Elétrica");
  const [tplSupplierId, setTplSupplierId] = useState("");
  const [tplSupplier, setTplSupplier] = useState("");
  const [tplFrequency, setTplFrequency] = useState<FrequencyType>("Mensal");
  const [tplReference, setTplReference] = useState("");
  const [tplStatus, setTplStatus] = useState<"Ativa" | "Inativa" | "Arquivada">("Ativa");

  const matchesPeriod = (date: string) => {
    if (periodFilter === "todos") return true;
    if (periodFilter === "ultimos-3-meses") return matchFinancialPeriod(date, "ultimos-3-meses", now);
    return date.startsWith(periodFilter);
  };

  // Filtered general expenses (Todas as saídas)
  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((item) => {
        if (!matchesPeriod(item.date)) return false;
        if (categoryFilter !== "todas" && item.category !== categoryFilter) return false;
        if (statusFilter === "pagos" && !item.isPaid) return false;
        if (statusFilter === "pendentes" && item.isPaid) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            item.description.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q) ||
            (item.supplier || "").toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, periodFilter, categoryFilter, statusFilter, search, now]);

  // Filtered recurring expenses (Despesas recorrentes)
  const filteredTemplates = useMemo(() => {
    return registeredExpenses.filter((item) => {
      if (templateStatusFilter !== "todas" && item.status !== templateStatusFilter) return false;
      if (categoryFilter !== "todas" && item.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.supplier.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [registeredExpenses, templateStatusFilter, categoryFilter, search]);

  // Helper to get unified payment history for any recurring expense
  const getPaymentsForTemplate = (tpl: RegisteredExpense) => {
    const map = new Map<string, RegisteredExpensePayment>();
    tpl.history.forEach((h) => map.set(h.id, h));
    expenses
      .filter((e) => e.registeredExpenseId === tpl.id)
      .forEach((e) => {
        if (!map.has(e.id)) {
          map.set(e.id, {
            id: e.id,
            date: e.date,
            amount: e.amount,
            ...optionalField("supplier", e.supplier),
            paymentMethod: e.paymentMethod,
            ...optionalField("notes", e.notes),
          });
        }
      });
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  };

  // Top KPIs
  const totalOutPeriod = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses],
  );

  const activeTemplates = useMemo(
    () => registeredExpenses.filter((e) => e.status === "Ativa"),
    [registeredExpenses],
  );

  const referenceCheckMonth =
    periodFilter !== "todos" && periodFilter !== "ultimos-3-meses" ? periodFilter : monthKey(now);

  const pendingInMonthCount = useMemo(() => {
    return activeTemplates.filter((tpl) => {
      const payments = getPaymentsForTemplate(tpl);
      return !payments.some((p) => p.date.startsWith(referenceCheckMonth));
    }).length;
  }, [activeTemplates, expenses, referenceCheckMonth]);

  // Filtered Payment History Tab entries (only payments linked to recurring expenses)
  const recurringPaymentsFeed = useMemo(() => {
    return filteredExpenses.filter((e) => Boolean(e.registeredExpenseId));
  }, [filteredExpenses]);

  const activeDetailExpense = useMemo(() => {
    if (!detailExpenseId) return null;
    return registeredExpenses.find((e) => e.id === detailExpenseId) || null;
  }, [registeredExpenses, detailExpenseId]);

  const supplierStats = useMemo(() => {
    const counts: Record<string, number> = {};
    const totals: Record<string, number> = {};
    const latest: Record<string, ExpenseEntry> = {};

    const byName = new Map<string, SupplierItem>();
    suppliers.forEach((s) => {
      byName.set(s.name.trim().toLowerCase(), s);
    });

    expenses.forEach((exp) => {
      const matchedId =
        exp.supplierId ||
        (exp.supplier ? byName.get(exp.supplier.trim().toLowerCase())?.id : undefined);
      if (!matchedId) return;
      counts[matchedId] = (counts[matchedId] || 0) + 1;
      totals[matchedId] = (totals[matchedId] || 0) + exp.amount;
      const cur = latest[matchedId];
      if (!cur || exp.date > cur.date) {
        latest[matchedId] = exp;
      }
    });

    return { counts, totals, latest };
  }, [expenses, suppliers]);

  const filteredSuppliers = useMemo(() => {
    return suppliers
      .filter((s) => {
        if (supplierStatusFilter !== "todos" && s.status !== supplierStatusFilter) {
          return false;
        }
        if (search.trim()) {
          const q = search.toLowerCase();
          const digits = search.replace(/\D/g, "");
          return (
            s.name.toLowerCase().includes(q) ||
            (s.contactName || "").toLowerCase().includes(q) ||
            (s.email || "").toLowerCase().includes(q) ||
            s.phone.toLowerCase().includes(q) ||
            (s.notes || "").toLowerCase().includes(q) ||
            (digits.length >= 2 &&
              (s.phone.replace(/\D/g, "").includes(digits) ||
                (s.document || "").replace(/\D/g, "").includes(digits)))
          );
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [suppliers, supplierStatusFilter, search]);

  const activeProfileSupplier = useMemo(
    () => suppliers.find((s) => s.id === selectedSupplierId) || null,
    [suppliers, selectedSupplierId],
  );

  const openSupplierModal = (supplier?: SupplierItem) => {
    setEditingSupplier(supplier || null);
    setSupplierModalOpen(true);
  };

  const handleLinkTemplateSelect = (templateId: string) => {
    setExpLinkedTemplateId(templateId);
    if (!templateId) return;
    const tpl = registeredExpenses.find((r) => r.id === templateId);
    if (tpl) {
      const matched = resolveSupplierByNameOrId(tpl.supplierId, tpl.supplier);
      setExpDescription(tpl.name);
      setExpCategory(tpl.category);
      setExpSupplierId(matched?.id || tpl.supplierId || "");
      setExpSupplier(matched?.name || tpl.supplier || "");
      setExpAmount(String(tpl.lastPaidAmount || tpl.referenceAmount));
    }
  };

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(expAmount.replace(",", "."));
    if (!expDescription.trim() || !parsedAmount || parsedAmount <= 0) return;

    const cleanSupplierName = expSupplier.trim() || undefined;
    const cleanSupplierId = expSupplierId || undefined;

    if (editingExpense) {
      onUpdateExpense({
        ...omitFields(editingExpense, "supplierId", "supplier", "notes", "paidDate"),
        description: expDescription.trim(),
        category: expCategory,
        amount: parsedAmount,
        date: expDate,
        ...optionalField("supplierId", cleanSupplierId),
        ...optionalField("supplier", cleanSupplierName),
        paymentMethod: expMethod,
        ...optionalField("notes", expNotes.trim() || undefined),
        isPaid: expIsPaid,
        ...optionalField("paidDate", expIsPaid ? expPaidDate || expDate : undefined),
      });
    } else if (expLinkedTemplateId && expIsPaid) {
      onRegisterPayment(expLinkedTemplateId, {
        amount: parsedAmount,
        date: expPaidDate || expDate,
        ...optionalField("supplierId", cleanSupplierId),
        ...optionalField("supplier", cleanSupplierName),
        paymentMethod: expMethod,
        ...optionalField("notes", expNotes.trim() || undefined),
      });
    } else {
      onAddExpense({
        description: expDescription.trim(),
        category: expCategory,
        amount: parsedAmount,
        date: expDate,
        ...optionalField("supplierId", cleanSupplierId),
        ...optionalField("supplier", cleanSupplierName),
        paymentMethod: expMethod,
        ...optionalField("notes", expNotes.trim() || undefined),
        ...optionalField("registeredExpenseId", expLinkedTemplateId || undefined),
        isPaid: expIsPaid,
        ...optionalField("paidDate", expIsPaid ? expPaidDate || expDate : undefined),
      });
    }

    setEditingExpense(null);
    setExpAmount("");
    setExpDescription("");
    setExpSupplierId("");
    setExpSupplier("");
    setExpNotes("");
    setExpLinkedTemplateId("");
    setNewExpenseOpen(false);
  };

  const openCreateTemplateModal = () => {
    setEditingTemplateId(undefined);
    setTplName("");
    setTplCategory(categories[0]?.name || "Energia Elétrica");
    setTplSupplierId("");
    setTplSupplier("");
    setTplFrequency("Mensal");
    setTplReference("");
    setTplStatus("Ativa");
    setTemplateModalOpen(true);
  };

  const openEditTemplateModal = (tpl: RegisteredExpense) => {
    const matched = resolveSupplierByNameOrId(tpl.supplierId, tpl.supplier);
    setEditingTemplateId(tpl.id);
    setTplName(tpl.name);
    setTplCategory(tpl.category);
    setTplSupplierId(matched?.id || tpl.supplierId || "");
    setTplSupplier(matched?.name || tpl.supplier);
    setTplFrequency(tpl.frequency);
    setTplReference(String(tpl.referenceAmount));
    setTplStatus(tpl.status);
    setTemplateModalOpen(true);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim()) return;
    const refVal = Number(tplReference.replace(",", ".")) || 0;
    const existing = editingTemplateId
      ? registeredExpenses.find((i) => i.id === editingTemplateId)
      : undefined;

    onSaveExpenseTemplate(
      {
        name: tplName.trim(),
        category: tplCategory,
        ...optionalField("supplierId", tplSupplierId || undefined),
        supplier: tplSupplier.trim() || "Não informado",
        frequency: tplFrequency,
        referenceAmount: refVal,
        lastPaidAmount: existing ? existing.lastPaidAmount : 0,
        lastPaidDate: existing ? existing.lastPaidDate : "",
        status: tplStatus,
      },
      editingTemplateId,
    );
    setTemplateModalOpen(false);
  };

  const sharedModals = (
    <>
      {/* Modal: Nova ou Editar Saída */}
      <Modal
        open={newExpenseOpen}
        onClose={() => {
          setNewExpenseOpen(false);
          setEditingExpense(null);
        }}
        title={editingExpense ? "Editar saída" : "Registrar nova saída"}
        subtitle={
          editingExpense
            ? "Atualize os dados, status de pagamento ou data desta saída"
            : "Lance uma despesa avulsa ou vincule a uma despesa recorrente cadastrada"
        }
      >
        <form onSubmit={handleCreateExpense} className="space-y-4">
          {!editingExpense && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Vincular a uma despesa recorrente (opcional)
              </label>
              <select
                value={expLinkedTemplateId}
                onChange={(e) => handleLinkTemplateSelect(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Saída avulsa (sem vínculo recorrente)</option>
                {registeredExpenses
                  .filter((r) => r.status !== "Arquivada")
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.category})
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Valor (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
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
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Descrição</label>
            <input
              type="text"
              required
              value={expDescription}
              onChange={(e) => setExpDescription(e.target.value)}
              placeholder="Ex.: Compra de filamento PETG Azul"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Fornecedor (opcional)
            </label>
            <SupplierSelector
              suppliers={suppliers}
              supplierPurchaseCounts={supplierStats.counts}
              selectedSupplierId={expSupplierId}
              fallbackSupplierName={expSupplier}
              onSelectSupplier={(id, name) => {
                setExpSupplierId(id);
                setExpSupplier(name);
              }}
              onSaveSupplier={onSaveSupplier}
              resetKey={expenseModalResetKey}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Categoria</label>
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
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
                Forma de pagamento
              </label>
              <select
                value={expMethod}
                onChange={(e) => setExpMethod(e.target.value as PaymentMethod)}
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
                checked={expIsPaid}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setExpIsPaid(checked);
                  if (checked && !expPaidDate) {
                    setExpPaidDate(getTodayISO());
                  }
                }}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Já foi pago</span>
            </label>

            {expIsPaid && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Data do pagamento
                </label>
                <input
                  type="date"
                  required
                  value={expPaidDate}
                  onChange={(e) => setExpPaidDate(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Observações</label>
            <textarea
              rows={2}
              value={expNotes}
              onChange={(e) => setExpNotes(e.target.value)}
              placeholder="Detalhes do pagamento, nota fiscal ou referência..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => {
                setNewExpenseOpen(false);
                setEditingExpense(null);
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
              {editingExpense ? "Salvar alterações" : "Salvar saída"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Confirmar exclusão de saída */}
      <Modal
        open={Boolean(deleteExpenseTarget)}
        onClose={() => setDeleteExpenseTarget(null)}
        title="Excluir saída"
        subtitle="Esta ação remove o registro de saída desta listagem"
      >
        {deleteExpenseTarget && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
              <p className="text-sm font-medium text-slate-900">
                {deleteExpenseTarget.description}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {formatCurrency(deleteExpenseTarget.amount)} ·{" "}
                {formatDateBR(deleteExpenseTarget.date)}
              </p>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setDeleteExpenseTarget(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => {
                  onDeleteExpense(deleteExpenseTarget.id);
                  setDeleteExpenseTarget(null);
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium cursor-pointer"
              >
                Excluir saída
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Cadastrar / Editar Despesa Recorrente */}
      <TemplateFormModal
        open={templateModalOpen}
        editing={Boolean(editingTemplateId)}
        categories={categories}
        suppliers={suppliers}
        supplierPurchaseCounts={supplierStats.counts}
        tplName={tplName}
        tplCategory={tplCategory}
        tplSupplierId={tplSupplierId}
        tplSupplier={tplSupplier}
        tplFrequency={tplFrequency}
        tplReference={tplReference}
        tplStatus={tplStatus}
        onChangeName={setTplName}
        onChangeCategory={setTplCategory}
        onChangeSupplier={(id, name) => {
          setTplSupplierId(id);
          setTplSupplier(name);
        }}
        onSaveSupplier={onSaveSupplier}
        onChangeFrequency={setTplFrequency}
        onChangeReference={setTplReference}
        onChangeStatus={setTplStatus}
        onClose={() => setTemplateModalOpen(false)}
        onSubmit={handleSaveTemplate}
      />

      {/* Modal: Registrar Pagamento */}
      <RegisterPaymentModal
        expense={payTarget}
        defaultMonth={periodFilter}
        suppliers={suppliers}
        supplierPurchaseCounts={supplierStats.counts}
        onSaveSupplier={onSaveSupplier}
        onClose={() => setPayTarget(null)}
        onConfirm={onRegisterPayment}
      />

      {/* Modal: Cadastrar / Editar Fornecedor */}
      <SupplierFormModal
        open={supplierModalOpen}
        onClose={() => {
          setSupplierModalOpen(false);
          setEditingSupplier(null);
        }}
        editingSupplier={editingSupplier}
        suppliers={suppliers}
        onSaveSupplier={onSaveSupplier}
      />

      {/* Modal: Confirmar Desativação / Reativação de Fornecedor */}
      <Modal
        open={Boolean(toggleSupplierStatusTarget)}
        onClose={() => setToggleSupplierStatusTarget(null)}
        title={
          toggleSupplierStatusTarget?.status === "Ativo"
            ? "Desativar fornecedor"
            : "Reativar fornecedor"
        }
        subtitle={
          toggleSupplierStatusTarget?.status === "Ativo"
            ? "O fornecedor deixará de aparecer na seleção de novas saídas, preservando todo o histórico financeiro."
            : "O fornecedor voltará a ficar disponível para seleção em novas saídas."
        }
      >
        {toggleSupplierStatusTarget && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                {toggleSupplierStatusTarget.name}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {toggleSupplierStatusTarget.phone} ·{" "}
                {supplierStats.counts[toggleSupplierStatusTarget.id] || 0} compra(s) vinculada(s)
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setToggleSupplierStatusTarget(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => {
                  onToggleSupplierStatus(toggleSupplierStatusTarget.id);
                  setToggleSupplierStatusTarget(null);
                }}
                className={`min-h-[44px] px-5 py-2 rounded-xl text-white text-sm font-medium cursor-pointer ${
                  toggleSupplierStatusTarget.status === "Ativo"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {toggleSupplierStatusTarget.status === "Ativo"
                  ? "Confirmar desativação"
                  : "Confirmar reativação"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Gerenciar categorias de saída */}
      <CategoryManagerModal
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
        title="Categorias de saída"
        subtitle="Crie categorias e escolha cores para diferenciar suas saídas"
        placeholder="Nova categoria de saída..."
        categories={categories}
        onUpdateCategories={onUpdateCategories}
        {...optionalField("onSaveCelebrate", onSaveCelebrate)}
        onRemoveCategory={(removedName, remaining) => {
          if (categoryFilter === removedName) {
            setCategoryFilter("todas");
          }
          if (expCategory === removedName) {
            setExpCategory(remaining[0]?.name || "Outros");
          }
          if (tplCategory === removedName) {
            setTplCategory(remaining[0]?.name || "Outros");
          }
        }}
      />
    </>
  );

  // If inspecting an individual supplier profile & purchase history
  if (activeProfileSupplier) {
    const supplierExpenses = expenses.filter((e) => {
      const matched = resolveSupplierByNameOrId(e.supplierId, e.supplier);
      return matched?.id === activeProfileSupplier.id;
    });
    return (
      <>
        <SupplierProfileView
          supplier={activeProfileSupplier}
          expenses={supplierExpenses}
          categories={categories}
          onBack={() => setSelectedSupplierId(null)}
          onEditSupplier={(s) => openSupplierModal(s)}
          onRequestToggleStatus={(s) => setToggleSupplierStatusTarget(s)}
          onNewExpenseForSupplier={(s) => openCreateExpenseModal(s)}
          onEditExpense={openEditExpenseModal}
          onRequestDeleteExpense={(exp) => setDeleteExpenseTarget(exp)}
          onToggleExpensePaid={onToggleExpensePaid}
        />
        {sharedModals}
      </>
    );
  }

  // If inspecting an individual recurring expense detail page
  if (activeDetailExpense) {
    const linked = expenses.filter((e) => e.registeredExpenseId === activeDetailExpense.id);
    return (
      <>
        <RecurringExpenseDetail
          expense={activeDetailExpense}
          linkedExpenses={linked}
          onBack={() => setDetailExpenseId(null)}
          onOpenRegisterPayment={(exp) => setPayTarget(exp)}
          onEdit={(exp) => openEditTemplateModal(exp)}
          onToggleArchive={onToggleArchiveExpense}
          onUpdateReferenceAmount={onUpdateReferenceAmount}
        />
        {sharedModals}
      </>
    );
  }

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Top 3 Indicators */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 items-stretch">
        <div className="col-span-2 sm:col-span-1 surface-kpi rounded-xl p-3.5 sm:p-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Total de saídas no período</p>
            <p className="mt-1 sm:mt-2 text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900">
              {formatCurrency(totalOutPeriod)}
            </p>
            <p className="mt-1 sm:mt-1.5 text-xs text-slate-500">
              {filteredExpenses.filter((e) => e.isPaid).length} pago(s) ·{" "}
              {filteredExpenses.filter((e) => !e.isPaid).length} pendente(s)
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl icon-pedestal icon-pedestal-rose flex items-center justify-center shrink-0">
            <ArrowDownLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <Button
          variant="migration"
          size="migration"
          type="button"
          onClick={() => setActiveTab("recorrentes")}
          className="h-full text-left rounded-xl p-3 sm:p-5 surface-kpi surface-kpi-interactive flex items-start justify-between gap-2 sm:gap-3 cursor-pointer min-w-0"
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 leading-snug">
              Despesas registradas
            </p>
            <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-mono tabular-nums font-bold text-slate-900">
              {registeredExpenses.filter((r) => r.status !== "Arquivada").length}
            </p>
            <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-xs text-slate-500 leading-tight">
              {activeTemplates.length} recorrentes ativas
            </p>
          </div>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
            <ReceiptText className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </Button>

        <Button
          variant="migration"
          size="migration"
          type="button"
          onClick={() => setActiveTab("recorrentes")}
          className="h-full text-left rounded-xl p-3 sm:p-5 surface-kpi surface-kpi-interactive flex items-start justify-between gap-2 sm:gap-3 cursor-pointer min-w-0"
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 leading-snug">
              Despesas pendentes
            </p>
            <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-mono tabular-nums font-bold text-amber-700">
              {pendingInMonthCount}
            </p>
            <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-xs text-slate-500 leading-tight">
              Sem pagamento em {referenceCheckMonth.split("-").reverse().join("/")}
            </p>
          </div>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl icon-pedestal icon-pedestal-amber flex items-center justify-center shrink-0">
            <Clock className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </Button>
      </div>

      {/* Internal Tab Navigation + Filters & Action Toolbar */}
      <div className="surface-card rounded-xl border p-3 sm:p-4 space-y-3 sm:space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          {/* 4 Internal Tabs */}
          <div
            role="tablist"
            aria-label="Seções de Saídas"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto"
          >
            {(
              [
                { id: "todas", label: "Todas as saídas", icon: Layers },
                { id: "recorrentes", label: "Despesas recorrentes", icon: ReceiptText },
                { id: "historico", label: "Histórico de pagamentos", icon: History },
                {
                  id: "fornecedores",
                  label: `Fornecedores (${suppliers.length})`,
                  icon: Building2,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <Button
                  variant="migration"
                  size="migration"
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? "bg-white text-blue-700 shadow-xs font-semibold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? "text-blue-600" : "text-slate-400"}`} />
                  <span>{tab.label}</span>
                </Button>
              );
            })}
          </div>

          {/* Primary Actions (Desktop) */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {activeTab === "recorrentes" && (
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={openCreateTemplateModal}
                className="min-h-[44px] w-full md:w-auto px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nova despesa recorrente</span>
              </Button>
            )}
            {activeTab === "fornecedores" && (
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => openSupplierModal()}
                className="min-h-[44px] w-full md:w-auto px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Novo fornecedor</span>
              </Button>
            )}
            {activeTab !== "recorrentes" && activeTab !== "fornecedores" && (
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => openCreateExpenseModal()}
                className="min-h-[44px] w-full md:w-auto px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nova saída</span>
              </Button>
            )}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeTab === "fornecedores"
                    ? "Pesquisar fornecedor por nome, contato, telefone ou CPF/CNPJ..."
                    : "Pesquisar por nome, descrição, categoria ou fornecedor..."
                }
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

          {activeTab === "fornecedores" ? (
            <div className="hidden md:flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start lg:self-auto">
              {(
                [
                  { id: "todos", label: "Todos" },
                  { id: "Ativo", label: "Ativos" },
                  { id: "Inativo", label: "Inativos" },
                ] as const
              ).map((opt) => (
                <Button
                  variant="migration"
                  size="migration"
                  key={opt.id}
                  type="button"
                  onClick={() => setSupplierStatusFilter(opt.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    supplierStatusFilter === opt.id
                      ? "bg-white text-blue-700 shadow-xs font-semibold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          ) : (
            <div className="hidden md:flex flex-wrap items-center gap-2">
              <select
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
                aria-label="Filtrar por período"
                className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filtrar por categoria"
                className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="todas">Todas as categorias</option>
                {categories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>

              {activeTab !== "recorrentes" && (
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "todos" | "pagos" | "pendentes")
                  }
                  aria-label="Filtrar por status de pagamento"
                  className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="todos">Todos os status</option>
                  <option value="pagos">Pagos</option>
                  <option value="pendentes">Pendentes</option>
                </select>
              )}

              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setCategoriesOpen(true)}
                className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Tag className="w-3.5 h-3.5 text-blue-600" />
                <span>Categorias ({categories.length})</span>
              </Button>
            </div>
          )}
        </div>

        {/* Primary Action (Mobile — abaixo da barra de pesquisa e filtro) */}
        <div className="md:hidden">
          {activeTab === "recorrentes" && (
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={openCreateTemplateModal}
              className="min-h-[44px] w-full px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova despesa recorrente</span>
            </Button>
          )}
          {activeTab === "fornecedores" && (
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => openSupplierModal()}
              className="min-h-[44px] w-full px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo fornecedor</span>
            </Button>
          )}
          {activeTab !== "recorrentes" && activeTab !== "fornecedores" && (
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => openCreateExpenseModal()}
              className="min-h-[44px] w-full px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova saída</span>
            </Button>
          )}
        </div>

        {/* Mobile Collapsible Filters */}
        {mobileFiltersOpen && (
          <div className="md:hidden rounded-xl surface-recessed p-2.5 space-y-2">
            {activeTab === "fornecedores" ? (
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "todos", label: "Todos" },
                    { id: "Ativo", label: "Ativos" },
                    { id: "Inativo", label: "Inativos" },
                  ] as const
                ).map((opt) => (
                  <Button
                    variant="migration"
                    size="migration"
                    key={opt.id}
                    type="button"
                    onClick={() => setSupplierStatusFilter(opt.id)}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      supplierStatusFilter === opt.id
                        ? "bg-blue-600 text-white font-semibold"
                        : "bg-white border border-slate-200 text-slate-600"
                    }`}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={periodFilter}
                    onChange={(e) => setPeriodFilter(e.target.value)}
                    aria-label="Filtrar por período"
                    className="min-h-[40px] w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {PERIOD_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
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

                  {activeTab !== "recorrentes" && (
                    <select
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value as "todos" | "pagos" | "pendentes")
                      }
                      aria-label="Filtrar por status de pagamento"
                      className="min-h-[40px] w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="todos">Todos os status</option>
                      <option value="pagos">Pagos</option>
                      <option value="pendentes">Pendentes</option>
                    </select>
                  )}

                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={() => setCategoriesOpen(true)}
                    className={`min-h-[40px] w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      activeTab === "recorrentes" ? "col-span-2" : ""
                    }`}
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
                        setPeriodFilter(monthKey(now));
                        setCategoryFilter("todas");
                        setStatusFilter("todos");
                      }}
                      className="text-xs font-medium text-blue-600 hover:underline px-1 py-0.5 cursor-pointer"
                    >
                      Restaurar filtros
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* TAB 1: TODAS AS SAÍDAS */}
      {activeTab === "todas" && (
        <>
          {filteredExpenses.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-8 text-center text-sm text-slate-500">
              Nenhuma saída encontrada para os filtros selecionados.
            </div>
          ) : (
            <>
              <div className="hidden md:block surface-card rounded-xl border overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-500">
                    Listagem geral de saídas financeiras (pagamentos recorrentes e gastos avulsos)
                  </span>
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrency(totalOutPeriod)}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                        <th className="py-3 px-5">Data</th>
                        <th className="py-3 px-4">Descrição</th>
                        <th className="py-3 px-4">Categoria</th>
                        <th className="py-3 px-4">Fornecedor</th>
                        <th className="py-3 px-4">Pagamento</th>
                        <th className="py-3 px-4 text-right">Valor</th>
                        <th className="py-3 px-5 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredExpenses.map((item) => {
                        const linkedTpl = item.registeredExpenseId
                          ? registeredExpenses.find((r) => r.id === item.registeredExpenseId)
                          : undefined;
                        return (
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
                                  Pendente
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-medium text-slate-900">{item.description}</p>
                              <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs">
                                {linkedTpl && (
                                  <Button
                                    variant="migration"
                                    size="migration"
                                    type="button"
                                    onClick={() => setDetailExpenseId(linkedTpl.id)}
                                    className="text-blue-600 hover:underline font-medium cursor-pointer"
                                  >
                                    Ver histórico ({linkedTpl.name})
                                  </Button>
                                )}
                                {item.notes && (
                                  <span className="text-slate-400">
                                    {linkedTpl ? "· " : ""}
                                    {item.notes}
                                  </span>
                                )}
                              </div>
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
                            <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                              {(() => {
                                const linkedSupplier = resolveSupplierByNameOrId(
                                  item.supplierId,
                                  item.supplier,
                                );
                                if (linkedSupplier) {
                                  return (
                                    <Button
                                      variant="migration"
                                      size="migration"
                                      type="button"
                                      onClick={() => setSelectedSupplierId(linkedSupplier.id)}
                                      className="font-medium text-slate-700 hover:text-blue-700 hover:underline text-left cursor-pointer"
                                    >
                                      {linkedSupplier.name}
                                    </Button>
                                  );
                                }
                                return <span>{item.supplier || "—"}</span>;
                              })()}
                              <span className="block text-[11px] text-slate-400">
                                {item.paymentMethod}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <Button
                                variant="migration"
                                size="migration"
                                type="button"
                                onClick={(e) => onToggleExpensePaid(item.id, getEventOrigin(e))}
                                aria-label={
                                  item.isPaid
                                    ? `Pago em ${formatDateBR(item.paidDate || item.date)} — clique para marcar como pendente`
                                    : `Marcar ${item.description} como pago`
                                }
                                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                                  item.isPaid
                                    ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80"
                                    : "bg-rose-600 text-white hover:bg-rose-700"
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
                            <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                              -{formatCurrency(item.amount)}
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => openEditExpenseModal(item)}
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
                                  onClick={() => setDeleteExpenseTarget(item)}
                                  aria-label={`Excluir ${item.description}`}
                                  title="Excluir saída"
                                  className="min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 hover:border-rose-200 inline-flex items-center justify-center transition-colors cursor-pointer"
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
              </div>

              <div className="md:hidden space-y-2.5">
                <div className="surface-card rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-500">
                    {filteredExpenses.length}{" "}
                    {filteredExpenses.length === 1 ? "saída exibida" : "saídas exibidas"}
                  </span>
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrency(totalOutPeriod)}
                  </span>
                </div>

                {filteredExpenses.map((item) => {
                  const linkedTpl = item.registeredExpenseId
                    ? registeredExpenses.find((r) => r.id === item.registeredExpenseId)
                    : undefined;
                  return (
                    <article
                      key={item.id}
                      className="surface-card surface-card-interactive rounded-xl border p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {item.description}
                        </p>
                        <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap shrink-0">
                          -{formatCurrency(item.amount)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: getCategoryColor(item.category, categories) }}
                          aria-hidden="true"
                        />
                        <span>{item.category}</span>
                        {(() => {
                          const linkedSupplier = resolveSupplierByNameOrId(
                            item.supplierId,
                            item.supplier,
                          );
                          if (linkedSupplier) {
                            return (
                              <>
                                <span aria-hidden="true">·</span>
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => setSelectedSupplierId(linkedSupplier.id)}
                                  className="font-medium text-blue-600 hover:underline cursor-pointer"
                                >
                                  {linkedSupplier.name}
                                </Button>
                              </>
                            );
                          }
                          if (item.supplier) {
                            return (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{item.supplier}</span>
                              </>
                            );
                          }
                          return null;
                        })()}
                        <span>
                          · {item.paymentMethod} · Data: {formatDateBR(item.date)}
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
                      {linkedTpl && (
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => setDetailExpenseId(linkedTpl.id)}
                          className="text-xs font-medium text-blue-600 inline-block cursor-pointer"
                        >
                          Ver despesa e histórico de preços →
                        </Button>
                      )}

                      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={(e) => onToggleExpensePaid(item.id, getEventOrigin(e))}
                          className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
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
                            onClick={() => openEditExpenseModal(item)}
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
                            onClick={() => setDeleteExpenseTarget(item)}
                            aria-label={`Excluir ${item.description}`}
                            className="min-h-[42px] min-w-[42px] p-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {/* TAB 2: DESPESAS RECORRENTES */}
      {activeTab === "recorrentes" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-xl">
              {(["Ativa", "Inativa", "Arquivada", "todas"] as const).map((st) => (
                <Button
                  variant="migration"
                  size="migration"
                  key={st}
                  type="button"
                  onClick={() => setTemplateStatusFilter(st)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    templateStatusFilter === st
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {st === "todas"
                    ? "Todas"
                    : st === "Ativa"
                      ? "Ativas"
                      : st === "Inativa"
                        ? "Inativas"
                        : "Arquivadas"}
                </Button>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Clique em qualquer despesa para ver detalhes e gráfico de preços
            </p>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
              Nenhuma despesa recorrente encontrada neste filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
              {filteredTemplates.map((exp) => {
                const payments = getPaymentsForTemplate(exp);
                const latest = payments[0];
                const prev = payments[1];
                const delta =
                  latest && prev ? formatPercentDelta(latest.amount, prev.amount) : null;
                const paidInCheckMonth = payments.some((p) =>
                  p.date.startsWith(referenceCheckMonth),
                );

                return (
                  <article
                    key={exp.id}
                    className="surface-card surface-card-interactive rounded-xl border p-3.5 sm:p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => setDetailExpenseId(exp.id)}
                          className="text-left min-w-0 group cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <h3 className="text-base font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                              {exp.name}
                            </h3>
                            <ActiveStatusLabel status={exp.status} />
                          </div>
                          <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{
                                backgroundColor: getCategoryColor(exp.category, categories),
                              }}
                              aria-hidden="true"
                            />
                            <span>
                              {exp.category} · {exp.supplier} · {exp.frequency}
                            </span>
                          </p>
                        </Button>

                        <div className="text-right shrink-0">
                          <span className="text-[11px] text-slate-400 block">
                            Último valor pago
                          </span>
                          <span className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                            {formatCurrency(latest ? latest.amount : exp.lastPaidAmount)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-slate-400 block">Valor de referência</span>
                          <span className="font-mono tabular-nums font-medium text-slate-800">
                            {formatCurrency(exp.referenceAmount)}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Último pagamento</span>
                          <span className="font-mono tabular-nums font-medium text-slate-800">
                            {formatDateBR(latest ? latest.date : exp.lastPaidDate)}
                          </span>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <span className="text-slate-400 block">
                            Mês ({referenceCheckMonth.split("-").reverse().join("/")})
                          </span>
                          {paidInCheckMonth ? (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Pago
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                              <Clock className="w-3.5 h-3.5" />
                              Pendente
                            </span>
                          )}
                        </div>
                      </div>

                      {delta && delta.direction !== "neutral" && (
                        <p
                          className={`mt-2.5 text-xs font-mono tabular-nums inline-flex items-center gap-1 ${
                            delta.direction === "up" ? "text-rose-600" : "text-emerald-700"
                          }`}
                        >
                          {delta.direction === "up" ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5" />
                          )}
                          <span>{delta.label} em relação ao pagamento anterior</span>
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      {exp.status !== "Arquivada" && (
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => setPayTarget(exp)}
                          className="min-h-[42px] px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Registrar pagamento</span>
                        </Button>
                      )}

                      <Button
                        variant="migration"
                        size="migration"
                        type="button"
                        onClick={() => setDetailExpenseId(exp.id)}
                        className="min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        <span>Detalhes e preços ({payments.length})</span>
                      </Button>

                      <Button
                        variant="migration"
                        size="migration"
                        type="button"
                        onClick={() => openEditTemplateModal(exp)}
                        aria-label={`Editar ${exp.name}`}
                        className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </Button>

                      <Button
                        variant="migration"
                        size="migration"
                        type="button"
                        onClick={() => onToggleArchiveExpense(exp.id)}
                        aria-label={
                          exp.status === "Arquivada"
                            ? `Reativar ${exp.name}`
                            : `Arquivar ${exp.name}`
                        }
                        className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                      >
                        {exp.status === "Arquivada" ? (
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
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: HISTÓRICO DE PAGAMENTOS & VARIAÇÃO DE PREÇOS */}
      {activeTab === "historico" && (
        <div className="space-y-4 sm:space-y-6">
          {/* Price Evolution Overview Table across all expense categories */}
          <section className="hidden md:block surface-card rounded-xl border overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                Variação de preços por despesa cadastrada
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Comparativo entre o último pagamento e o registro anterior (clique para abrir o
                gráfico completo)
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                    <th className="py-3 px-5">Despesa</th>
                    <th className="py-3 px-4">Categoria</th>
                    <th className="py-3 px-4 text-right">Anterior</th>
                    <th className="py-3 px-4 text-right">Último valor</th>
                    <th className="py-3 px-4 text-right">Diferença (R$)</th>
                    <th className="py-3 px-4 text-right">Variação (%)</th>
                    <th className="py-3 px-5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {registeredExpenses
                    .filter((r) =>
                      categoryFilter === "todas" ? true : r.category === categoryFilter,
                    )
                    .map((exp) => {
                      const payments = getPaymentsForTemplate(exp);
                      const latest = payments[0];
                      const prev = payments[1];
                      const diff = latest && prev ? latest.amount - prev.amount : null;
                      const pct =
                        latest && prev ? formatPercentDelta(latest.amount, prev.amount) : null;

                      return (
                        <tr key={exp.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-5 font-medium text-slate-900">{exp.name}</td>
                          <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: getCategoryColor(exp.category, categories),
                                }}
                                aria-hidden="true"
                              />
                              <span>{exp.category}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                            {prev ? formatCurrency(prev.amount) : "—"}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                            {latest ? formatCurrency(latest.amount) : "—"}
                          </td>
                          <td
                            className={`py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium whitespace-nowrap ${
                              diff === null
                                ? "text-slate-400"
                                : diff > 0
                                  ? "text-rose-600"
                                  : diff < 0
                                    ? "text-emerald-700"
                                    : "text-slate-500"
                            }`}
                          >
                            {diff !== null ? `${diff > 0 ? "+" : ""}${formatCurrency(diff)}` : "—"}
                          </td>
                          <td
                            className={`py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium whitespace-nowrap ${
                              !pct || pct.direction === "neutral"
                                ? "text-slate-400"
                                : pct.direction === "up"
                                  ? "text-rose-600"
                                  : "text-emerald-700"
                            }`}
                          >
                            {pct ? pct.label : "—"}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => setDetailExpenseId(exp.id)}
                              className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                            >
                              Ver evolução
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="md:hidden space-y-2.5">
            <div className="surface-card rounded-xl border px-3.5 py-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Variação de preços por despesa cadastrada
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Toque para abrir o gráfico completo de evolução
              </p>
            </div>

            {registeredExpenses
              .filter((r) => (categoryFilter === "todas" ? true : r.category === categoryFilter))
              .map((exp) => {
                const payments = getPaymentsForTemplate(exp);
                const latest = payments[0];
                const prev = payments[1];
                const diff = latest && prev ? latest.amount - prev.amount : null;
                const pct = latest && prev ? formatPercentDelta(latest.amount, prev.amount) : null;

                return (
                  <Button
                    variant="migration"
                    size="migration"
                    key={exp.id}
                    type="button"
                    onClick={() => setDetailExpenseId(exp.id)}
                    className="w-full text-left surface-card surface-card-interactive rounded-xl border p-3.5 flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{exp.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {exp.category} · Anterior: {prev ? formatCurrency(prev.amount) : "—"}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                        {latest ? formatCurrency(latest.amount) : "—"}
                      </p>
                      {diff !== null && pct && (
                        <p
                          className={`text-[11px] font-mono tabular-nums ${
                            diff > 0
                              ? "text-rose-600"
                              : diff < 0
                                ? "text-emerald-700"
                                : "text-slate-400"
                          }`}
                        >
                          {diff > 0 ? "+" : ""}
                          {formatCurrency(diff)} ({pct.label})
                        </p>
                      )}
                    </div>
                  </Button>
                );
              })}
          </section>

          {/* Individual Payments Chronological Log */}
          {recurringPaymentsFeed.length === 0 ? (
            <section className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                    Pagamentos realizados no período
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Todos os pagamentos vinculados a despesas recorrentes preservados por data
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">0 registro(s)</span>
              </div>
              <div className="p-8 text-center text-sm text-slate-500">
                Nenhum pagamento vinculado encontrado neste período.
              </div>
            </section>
          ) : (
            <>
              <section className="hidden md:block surface-card rounded-xl border overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Pagamentos realizados no período
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Todos os pagamentos vinculados a despesas recorrentes preservados por data
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {recurringPaymentsFeed.length} registro(s)
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                        <th className="py-3 px-5">Data</th>
                        <th className="py-3 px-4">Despesa / Descrição</th>
                        <th className="py-3 px-4">Fornecedor</th>
                        <th className="py-3 px-4">Pagamento</th>
                        <th className="py-3 px-4 text-right">Valor pago</th>
                        <th className="py-3 px-5 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {recurringPaymentsFeed.map((item) => (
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
                                Pendente
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() =>
                                item.registeredExpenseId &&
                                setDetailExpenseId(item.registeredExpenseId)
                              }
                              className="font-medium text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                            >
                              {item.description}
                            </Button>
                            {item.notes && (
                              <p className="text-xs text-slate-400 mt-0.5">{item.notes}</p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {(() => {
                              const linkedSupplier = resolveSupplierByNameOrId(
                                item.supplierId,
                                item.supplier,
                              );
                              if (linkedSupplier) {
                                return (
                                  <Button
                                    variant="migration"
                                    size="migration"
                                    type="button"
                                    onClick={() => setSelectedSupplierId(linkedSupplier.id)}
                                    className="font-medium text-slate-700 hover:text-blue-700 hover:underline text-left cursor-pointer"
                                  >
                                    {linkedSupplier.name}
                                  </Button>
                                );
                              }
                              return <span>{item.supplier || "—"}</span>;
                            })()}
                            <span className="block text-[11px] text-slate-400">
                              {item.paymentMethod}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={(e) => onToggleExpensePaid(item.id, getEventOrigin(e))}
                              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                                item.isPaid
                                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80"
                                  : "bg-rose-600 text-white hover:bg-rose-700"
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
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                            {formatCurrency(item.amount)}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Button
                                variant="migration"
                                size="migration"
                                type="button"
                                onClick={() => openEditExpenseModal(item)}
                                aria-label={`Editar ${item.description}`}
                                className="min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 inline-flex items-center justify-center cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                variant="migration"
                                size="migration"
                                type="button"
                                onClick={() => setDeleteExpenseTarget(item)}
                                aria-label={`Excluir ${item.description}`}
                                className="min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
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
              </section>

              <section className="md:hidden space-y-2.5">
                <div className="surface-card rounded-xl border px-3.5 py-3 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Pagamentos realizados no período
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Lançamentos vinculados a despesas recorrentes
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                    {recurringPaymentsFeed.length} reg.
                  </span>
                </div>

                {recurringPaymentsFeed.map((item) => (
                  <article
                    key={item.id}
                    className="surface-card surface-card-interactive rounded-xl border p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900 leading-snug">
                        {item.description}
                      </p>
                      <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                        {formatCurrency(item.amount)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span>{formatDateBR(item.date)}</span>
                      <span aria-hidden="true">·</span>
                      {(() => {
                        const linkedSupplier = resolveSupplierByNameOrId(
                          item.supplierId,
                          item.supplier,
                        );
                        if (linkedSupplier) {
                          return (
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => setSelectedSupplierId(linkedSupplier.id)}
                              className="font-medium text-blue-600 hover:underline cursor-pointer"
                            >
                              {linkedSupplier.name}
                            </Button>
                          );
                        }
                        return <span>{item.supplier || "—"}</span>;
                      })()}
                      <span aria-hidden="true">·</span>
                      <span>{item.paymentMethod}</span>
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
                    {item.notes && <p className="text-xs text-slate-400">{item.notes}</p>}
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <Button
                        variant="migration"
                        size="migration"
                        type="button"
                        onClick={(e) => onToggleExpensePaid(item.id, getEventOrigin(e))}
                        className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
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
                          onClick={() => openEditExpenseModal(item)}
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
                          onClick={() => setDeleteExpenseTarget(item)}
                          aria-label={`Excluir ${item.description}`}
                          className="min-h-[42px] min-w-[42px] p-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 4: FORNECEDORES */}
      {activeTab === "fornecedores" && (
        <>
          {filteredSuppliers.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-8 text-center space-y-3">
              <p className="text-sm text-slate-500">
                Nenhum fornecedor encontrado para a busca ou filtro atual.
              </p>
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => openSupplierModal()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cadastrar fornecedor</span>
              </Button>
            </div>
          ) : (
            <>
              <div className="hidden md:block surface-card rounded-xl border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                        <th className="py-3 px-5">Fornecedor</th>
                        <th className="py-3 px-4">Telefone / Contato</th>
                        <th className="py-3 px-4 text-center">Compras</th>
                        <th className="py-3 px-4">Última compra</th>
                        <th className="py-3 px-4 text-right">Total gasto</th>
                        <th className="py-3 px-5 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredSuppliers.map((sup) => {
                        const count = supplierStats.counts[sup.id] || 0;
                        const total = supplierStats.totals[sup.id] || 0;
                        const latest = supplierStats.latest[sup.id];
                        return (
                          <tr
                            key={sup.id}
                            className={`hover:bg-slate-50/70 transition-colors ${
                              sup.status === "Inativo" ? "opacity-75" : ""
                            }`}
                          >
                            <td className="py-3.5 px-5">
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => setSelectedSupplierId(sup.id)}
                                  className="font-medium text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                                >
                                  {sup.name}
                                </Button>
                                <ActiveStatusLabel status={sup.status} />
                              </div>
                              {(sup.contactName || sup.document) && (
                                <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xs">
                                  {[sup.contactName, sup.document].filter(Boolean).join(" · ")}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="font-mono tabular-nums text-xs text-slate-700 block">
                                {sup.phone}
                              </span>
                              {sup.email && (
                                <span className="text-[11px] text-slate-400 block mt-0.5 truncate max-w-[190px]">
                                  {sup.email}
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-center font-mono tabular-nums font-medium text-slate-800">
                              {count}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-600">
                              {latest ? (
                                <div className="max-w-[220px]">
                                  <span className="font-mono tabular-nums font-medium text-slate-800 block">
                                    {formatDateBR(latest.date)}
                                  </span>
                                  <span className="text-[11px] text-slate-400 truncate block">
                                    {latest.description}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-slate-400">Sem compras</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                              {formatCurrency(total)}
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => setSelectedSupplierId(sup.id)}
                                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Ver perfil</span>
                                </Button>
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => openSupplierModal(sup)}
                                  aria-label={`Editar ${sup.name}`}
                                  title="Editar fornecedor"
                                  className="min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 inline-flex items-center justify-center cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => setToggleSupplierStatusTarget(sup)}
                                  aria-label={
                                    sup.status === "Ativo"
                                      ? `Desativar ${sup.name}`
                                      : `Reativar ${sup.name}`
                                  }
                                  title={
                                    sup.status === "Ativo"
                                      ? "Desativar fornecedor"
                                      : "Reativar fornecedor"
                                  }
                                  className={`min-h-[36px] min-w-[36px] p-2 rounded-lg border border-slate-200 inline-flex items-center justify-center transition-colors cursor-pointer ${
                                    sup.status === "Ativo"
                                      ? "text-slate-500 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200"
                                      : "text-blue-600 hover:bg-blue-50 hover:border-blue-200"
                                  }`}
                                >
                                  {sup.status === "Ativo" ? (
                                    <PauseCircle className="w-3.5 h-3.5" />
                                  ) : (
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  )}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="md:hidden space-y-2.5">
                {filteredSuppliers.map((sup) => {
                  const count = supplierStats.counts[sup.id] || 0;
                  const total = supplierStats.totals[sup.id] || 0;
                  const latest = supplierStats.latest[sup.id];
                  return (
                    <article
                      key={sup.id}
                      className={`surface-card surface-card-interactive rounded-xl border p-3.5 space-y-2.5 ${
                        sup.status === "Inativo" ? "opacity-80" : ""
                      }`}
                    >
                      <Button
                        variant="migration"
                        size="migration"
                        type="button"
                        onClick={() => setSelectedSupplierId(sup.id)}
                        className="w-full text-left space-y-1 cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900">{sup.name}</p>
                            <div className="mt-0.5">
                              <ActiveStatusLabel status={sup.status} />
                            </div>
                          </div>
                          <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                            {formatCurrency(total)}
                          </span>
                        </div>
                        <p className="text-xs font-mono tabular-nums text-slate-500">
                          {sup.phone} · {count} compra(s)
                        </p>
                        <p className="text-xs text-slate-500">
                          Última compra:{" "}
                          {latest
                            ? `${formatDateBR(latest.date)} (${latest.description})`
                            : "Nenhuma ainda"}
                        </p>
                      </Button>

                      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <Button
                          variant="migration"
                          size="migration"
                          type="button"
                          onClick={() => setSelectedSupplierId(sup.id)}
                          className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                          <span>Ver perfil</span>
                        </Button>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={() => openSupplierModal(sup)}
                            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </Button>
                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={() => setToggleSupplierStatusTarget(sup)}
                            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {sup.status === "Ativo" ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5" />
                                <span>Desativar</span>
                              </>
                            ) : (
                              <>
                                <RotateCcw className="w-3.5 h-3.5 text-blue-600" />
                                <span>Reativar</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {sharedModals}
    </div>
  );
}

function TemplateFormModal({
  open,
  editing,
  categories,
  suppliers,
  supplierPurchaseCounts,
  tplName,
  tplCategory,
  tplSupplierId,
  tplSupplier,
  tplFrequency,
  tplReference,
  tplStatus,
  onChangeName,
  onChangeCategory,
  onChangeSupplier,
  onSaveSupplier,
  onChangeFrequency,
  onChangeReference,
  onChangeStatus,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: boolean;
  categories: CategoryItem[];
  suppliers: SupplierItem[];
  supplierPurchaseCounts: Record<string, number>;
  tplName: string;
  tplCategory: string;
  tplSupplierId: string;
  tplSupplier: string;
  tplFrequency: FrequencyType;
  tplReference: string;
  tplStatus: "Ativa" | "Inativa" | "Arquivada";
  onChangeName: (v: string) => void;
  onChangeCategory: (v: string) => void;
  onChangeSupplier: (id: string, name: string) => void;
  onSaveSupplier: (data: Omit<SupplierItem, "id" | "createdAt">, editId?: string) => SupplierItem;
  onChangeFrequency: (v: FrequencyType) => void;
  onChangeReference: (v: string) => void;
  onChangeStatus: (v: "Ativa" | "Inativa" | "Arquivada") => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Editar despesa recorrente" : "Nova despesa recorrente"}
      subtitle="Cadastro reutilizável para registrar pagamentos mensais e acompanhar a evolução de preços"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">Nome da despesa</label>
          <input
            type="text"
            required
            value={tplName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder="Ex.: Energia elétrica, Filamentos, Aluguel..."
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">Categoria</label>
          <select
            value={tplCategory}
            onChange={(e) => onChangeCategory(e.target.value)}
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
            Fornecedor padrão (opcional)
          </label>
          <SupplierSelector
            suppliers={suppliers}
            supplierPurchaseCounts={supplierPurchaseCounts}
            selectedSupplierId={tplSupplierId}
            fallbackSupplierName={tplSupplier === "Não informado" ? "" : tplSupplier}
            onSelectSupplier={onChangeSupplier}
            onSaveSupplier={onSaveSupplier}
            resetKey={`${open}-${editing}`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Frequência</label>
            <select
              value={tplFrequency}
              onChange={(e) => onChangeFrequency(e.target.value as FrequencyType)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="Mensal">Mensal</option>
              <option value="Bimestral">Bimestral</option>
              <option value="Anual">Anual</option>
              <option value="Sob demanda">Sob demanda</option>
              <option value="Eventual">Eventual</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Valor de referência (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={tplReference}
              onChange={(e) => onChangeReference(e.target.value)}
              placeholder="0,00"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Situação</label>
            <select
              value={tplStatus}
              onChange={(e) => onChangeStatus(e.target.value as "Ativa" | "Inativa" | "Arquivada")}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="Ativa">Ativa</option>
              <option value="Inativa">Inativa</option>
              <option value="Arquivada">Arquivada</option>
            </select>
          </div>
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
            {editing ? "Salvar alterações" : "Cadastrar despesa"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
