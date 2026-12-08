import { optionalField, omitFields } from "@/features/gevga/utils/optional";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AppShell, PAGE_META } from "./components/layout/AppShell";
import { ConfettiBurst, MoneyConfettiOverlay } from "./components/ui/MoneyConfettiOverlay";
import {
  INITIAL_CUSTOMERS,
  INITIAL_EXPENSES,
  INITIAL_INCOMES,
  INITIAL_MATERIALS,
  INITIAL_MONTHLY_CASHFLOW,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_REGISTERED_EXPENSES,
  INITIAL_SETTINGS,
  INITIAL_SUPPLIERS,
} from "./data/mockData";
import { DashboardPage } from "./screens/DashboardPage";
import { FinanceOverviewPage } from "./screens/FinanceOverviewPage";
import { FinanceIncomesPage } from "./screens/FinanceIncomesPage";
import { FinanceExpensesPage } from "./screens/FinanceExpensesPage";
import { CalculatorPage } from "./screens/CalculatorPage";
import { MaterialsPage } from "./screens/MaterialsPage";
import { ProductsPage } from "./screens/ProductsPage";
import { OrdersPage } from "./screens/OrdersPage";
import { ReportsPage } from "./screens/ReportsPage";
import { SettingsPage } from "./screens/SettingsPage";
import { PublicSitePlaceholder } from "./screens/PublicSitePlaceholder";
import { AppRoute, getPathForPage, parsePathname } from "./utils/routing";
import { getTodayISO } from "./utils/format";
import {
  applyAppearanceToDocument,
  getSystemPrefersDark,
  loadSavedAppearance,
  resolveTheme,
  saveAppearance,
} from "./utils/appearance";
import {
  playExpensePaidSound,
  playIncomePaidSound,
  playOrderCompletedSound,
  playSaveSound,
} from "./utils/soundEffects";
import { INITIAL_SITE_THEMES, resolveEffectiveSiteTheme } from "./data/siteThemes";
import {
  BusinessSettings,
  CustomerItem,
  ExpenseEntry,
  IncomeEntry,
  ManualOrderStatus,
  MaterialItem,
  OrderItem,
  PageId,
  ProductItem,
  RegisteredExpense,
  RegisteredExpensePayment,
  SiteTheme,
  SiteThemeSchedule,
  SupplierItem,
} from "./types";

interface WorkspaceValue {
  views: Record<PageId, React.ReactNode>;
  storefront: React.ReactNode;
  shell: Omit<React.ComponentProps<typeof AppShell>, "children" | "activePage">;
  burst: ConfettiBurst | null;
}
const WorkspaceContext = createContext<WorkspaceValue | null>(null);
export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("Workspace provider missing");
  return value;
}
export function SystemScreen({ page }: { page: PageId }) {
  const workspace = useWorkspace();
  return (
    <>
      <MoneyConfettiOverlay burst={workspace.burst} />
      <AppShell activePage={page} {...workspace.shell}>
        {workspace.views[page]}
      </AppShell>
    </>
  );
}
export function StorefrontScreen() {
  return useWorkspace().storefront;
}
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  // Demo state (in-memory only, structured for future Supabase integration)
  const [incomes, setIncomes] = useState<IncomeEntry[]>(INITIAL_INCOMES);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>(INITIAL_EXPENSES);
  const [registeredExpenses, setRegisteredExpenses] = useState<RegisteredExpense[]>(
    INITIAL_REGISTERED_EXPENSES,
  );
  const [materials, setMaterials] = useState<MaterialItem[]>(INITIAL_MATERIALS);
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>(INITIAL_SUPPLIERS);
  const [customers, setCustomers] = useState<CustomerItem[]>(INITIAL_CUSTOMERS);
  const [orders, setOrders] = useState<OrderItem[]>(INITIAL_ORDERS);
  const [settings, setSettings] = useState<BusinessSettings>(() => ({
    ...INITIAL_SETTINGS,
  }));
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);
  useEffect(() => {
    setSettings((prev) => ({ ...prev, ...loadSavedAppearance() }));
  }, []);
  const [siteThemes, setSiteThemes] = useState<SiteTheme[]>(INITIAL_SITE_THEMES);
  const [manualSiteThemeId, setManualSiteThemeId] = useState<string>("default");
  const [themeClock, setThemeClock] = useState<Date>(() => new Date());
  const [confettiBurst, setConfettiBurst] = useState<ConfettiBurst | null>(null);

  // Track device color-scheme changes when theme === 'auto'
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    setSystemPrefersDark(media.matches);
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  // Apply & persist appearance preferences globally
  useEffect(() => {
    const resolved = resolveTheme(settings.theme, systemPrefersDark);
    applyAppearanceToDocument(resolved, settings.iconStyle);
    saveAppearance({
      theme: settings.theme,
      iconStyle: settings.iconStyle,
    });
  }, [settings.theme, settings.iconStyle, systemPrefersDark]);

  // Prevent mouse wheel from accidentally incrementing/decrementing number inputs while scrolling
  useEffect(() => {
    const handleWheel = () => {
      const active = document.activeElement;
      if (active instanceof HTMLInputElement && active.type === "number") {
        active.blur();
      }
    };
    document.addEventListener("wheel", handleWheel, { passive: true, capture: true });
    return () => document.removeEventListener("wheel", handleWheel, { capture: true });
  }, []);

  // Periodic clock & automatic reversion to Tema padrão when a scheduled site theme period ends
  useEffect(() => {
    const checkSchedules = () => {
      const now = new Date();
      setThemeClock(now);
      const nowMs = now.getTime();
      let hadExpired = false;

      setSiteThemes((prev) => {
        const next = prev.map((theme) => {
          if (theme.isDefault || !theme.schedule?.enabled) return theme;
          const endMs = new Date(theme.schedule.endAt).getTime();
          if (!Number.isNaN(endMs) && nowMs > endMs) {
            hadExpired = true;
            return {
              ...theme,
              schedule: {
                ...theme.schedule,
                enabled: false,
              },
            };
          }
          return theme;
        });
        return hadExpired ? next : prev;
      });

      if (hadExpired) {
        setManualSiteThemeId("default");
      }
    };

    checkSchedules();
    const timer = window.setInterval(checkSchedules, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const triggerSaveConfetti = (origin?: { x: number; y: number }) => {
    playSaveSound();
    setConfettiBurst({
      id: Date.now() + Math.random(),
      kind: "save",
      ...optionalField("x", origin?.x),
      ...optionalField("y", origin?.y),
    });
  };

  const celebratePayment = (
    kind: "income" | "expense" | "order",
    origin?: { x: number; y: number },
  ) => {
    if (kind === "income") {
      playIncomePaidSound();
    } else if (kind === "expense") {
      playExpensePaidSound();
    } else {
      playOrderCompletedSound();
    }
    setConfettiBurst({
      id: Date.now() + Math.random(),
      kind,
      ...optionalField("x", origin?.x),
      ...optionalField("y", origin?.y),
    });
  };

  const navigateToPage = (page: PageId) => {
    void navigate({ to: getPathForPage(page) });
  };
  const navigateToSite = () => {
    void navigate({ to: "/" });
  };

  const handleAddIncome = (entry: Omit<IncomeEntry, "id">, origin?: { x: number; y: number }) => {
    setIncomes((prev) => [{ ...entry, id: `inc-${Date.now()}` }, ...prev]);
    if (entry.isPaid) {
      celebratePayment("income", origin);
    } else {
      triggerSaveConfetti(origin);
    }
  };

  const handleUpdateIncome = (updated: IncomeEntry, origin?: { x: number; y: number }) => {
    const previous = incomes.find((i) => i.id === updated.id);
    setIncomes((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    if (!previous?.isPaid && updated.isPaid) {
      celebratePayment("income", origin);
    } else {
      triggerSaveConfetti(origin);
    }
  };

  const handleDeleteIncome = (id: string) => {
    setIncomes((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleIncomePaid = (id: string, origin?: { x: number; y: number }) => {
    const target = incomes.find((item) => item.id === id);
    if (!target) return;
    const nextPaid = !target.isPaid;
    const today = getTodayISO();

    setIncomes((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...omitFields(item, "paidDate"),
              isPaid: nextPaid,
              ...optionalField("paidDate", nextPaid ? item.paidDate || today : undefined),
            }
          : item,
      ),
    );

    if (nextPaid) {
      celebratePayment("income", origin);
    }
  };

  const handleAddExpense = (entry: Omit<ExpenseEntry, "id">, origin?: { x: number; y: number }) => {
    setExpenses((prev) => [{ ...entry, id: `exp-${Date.now()}` }, ...prev]);
    if (entry.isPaid) {
      celebratePayment("expense", origin);
    } else {
      triggerSaveConfetti(origin);
    }
  };

  const handleUpdateExpense = (updated: ExpenseEntry, origin?: { x: number; y: number }) => {
    const previous = expenses.find((e) => e.id === updated.id);
    setExpenses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));

    if (updated.registeredExpenseId) {
      setRegisteredExpenses((prev) =>
        prev.map((reg) => {
          if (reg.id !== updated.registeredExpenseId) return reg;
          const nextHistory = reg.history.map((h) =>
            h.id === updated.id
              ? {
                  ...h,
                  date: updated.paidDate || updated.date,
                  amount: updated.amount,
                  ...optionalField("supplierId", updated.supplierId),
                  ...optionalField("supplier", updated.supplier || reg.supplier),
                  paymentMethod: updated.paymentMethod,
                  ...optionalField("notes", updated.notes),
                }
              : h,
          );
          return { ...reg, history: nextHistory };
        }),
      );
    }

    if (!previous?.isPaid && updated.isPaid) {
      celebratePayment("expense", origin);
    } else {
      triggerSaveConfetti(origin);
    }
  };

  const handleDeleteExpense = (id: string) => {
    const target = expenses.find((e) => e.id === id);
    setExpenses((prev) => prev.filter((item) => item.id !== id));

    if (target?.registeredExpenseId) {
      setRegisteredExpenses((prev) =>
        prev.map((reg) => {
          if (reg.id !== target.registeredExpenseId) return reg;
          const remaining = reg.history
            .filter((h) => h.id !== id)
            .sort((a, b) => b.date.localeCompare(a.date));
          return {
            ...reg,
            lastPaidAmount: remaining[0]?.amount ?? reg.referenceAmount,
            lastPaidDate: remaining[0]?.date ?? reg.lastPaidDate,
            history: remaining,
          };
        }),
      );
    }
  };

  const handleToggleExpensePaid = (id: string, origin?: { x: number; y: number }) => {
    const target = expenses.find((item) => item.id === id);
    if (!target) return;
    const nextPaid = !target.isPaid;
    const today = getTodayISO();

    setExpenses((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...omitFields(item, "paidDate"),
              isPaid: nextPaid,
              ...optionalField("paidDate", nextPaid ? item.paidDate || today : undefined),
            }
          : item,
      ),
    );

    if (nextPaid) {
      celebratePayment("expense", origin);
    }
  };

  const handleSaveExpenseTemplate = (
    data: Omit<RegisteredExpense, "id" | "history">,
    editId?: string,
  ) => {
    if (editId) {
      setRegisteredExpenses((prev) =>
        prev.map((item) => (item.id === editId ? { ...item, ...data } : item)),
      );
      triggerSaveConfetti();
      return;
    }
    const created: RegisteredExpense = {
      ...data,
      id: `reg-${Date.now()}`,
      history: [],
    };
    setRegisteredExpenses((prev) => [created, ...prev]);
    triggerSaveConfetti();
  };

  const handleRegisterPayment = (
    expenseId: string,
    payment: Omit<RegisteredExpensePayment, "id">,
    updatedReferenceAmount?: number,
  ) => {
    const entryId = `exp-${Date.now()}`;
    let expenseName = "";
    let expenseCategory = "";
    let expenseSupplierId = payment.supplierId;
    let expenseSupplier = payment.supplier || "";

    setRegisteredExpenses((prev) =>
      prev.map((exp) => {
        if (exp.id !== expenseId) return exp;
        expenseName = exp.name;
        expenseCategory = exp.category;
        if (!expenseSupplier && payment.supplier === undefined) {
          expenseSupplier = exp.supplier;
          expenseSupplierId = exp.supplierId;
        } else if (!expenseSupplierId && expenseSupplier && exp.supplier === expenseSupplier) {
          expenseSupplierId = exp.supplierId;
        }
        return {
          ...exp,
          referenceAmount:
            updatedReferenceAmount !== undefined ? updatedReferenceAmount : exp.referenceAmount,
          lastPaidAmount: payment.amount,
          lastPaidDate: payment.date,
          history: [
            ...exp.history,
            {
              ...payment,
              id: entryId,
              ...optionalField("supplierId", expenseSupplierId),
              ...optionalField("supplier", expenseSupplier || undefined),
            },
          ],
        };
      }),
    );

    if (expenseName) {
      setExpenses((prev) => [
        {
          id: entryId,
          description: `${expenseName}`,
          category: expenseCategory,
          amount: payment.amount,
          date: payment.date,
          ...optionalField("supplierId", expenseSupplierId),
          ...optionalField("supplier", expenseSupplier || undefined),
          paymentMethod: payment.paymentMethod,
          ...optionalField("notes", payment.notes),
          registeredExpenseId: expenseId,
          isPaid: true,
          ...optionalField("paidDate", payment.date),
        },
        ...prev,
      ]);
      celebratePayment("expense");
    }
  };

  const handleSaveSupplier = (
    data: Omit<SupplierItem, "id" | "createdAt">,
    editId?: string,
  ): SupplierItem => {
    if (editId) {
      let updatedSupplier: SupplierItem | undefined;
      setSuppliers((prev) =>
        prev.map((s) => {
          if (s.id !== editId) return s;
          updatedSupplier = { ...s, ...data };
          return updatedSupplier;
        }),
      );
      setExpenses((prev) =>
        prev.map((e) => (e.supplierId === editId ? { ...e, supplier: data.name } : e)),
      );
      setRegisteredExpenses((prev) =>
        prev.map((reg) => ({
          ...reg,
          supplier: reg.supplierId === editId ? data.name : reg.supplier,
          history: reg.history.map((h) =>
            h.supplierId === editId ? { ...h, supplier: data.name } : h,
          ),
        })),
      );
      triggerSaveConfetti();
      return (
        updatedSupplier || {
          ...data,
          id: editId,
          createdAt: getTodayISO(),
        }
      );
    }

    const created: SupplierItem = {
      ...data,
      id: `sup-${Date.now()}`,
      createdAt: getTodayISO(),
    };
    setSuppliers((prev) => [created, ...prev]);
    triggerSaveConfetti();
    return created;
  };

  const handleToggleSupplierStatus = (supplierId: string) => {
    setSuppliers((prev) =>
      prev.map((s) =>
        s.id === supplierId ? { ...s, status: s.status === "Ativo" ? "Inativo" : "Ativo" } : s,
      ),
    );
    triggerSaveConfetti();
  };

  const handleToggleArchiveExpense = (expenseId: string) => {
    setRegisteredExpenses((prev) =>
      prev.map((exp) => {
        if (exp.id !== expenseId) return exp;
        return {
          ...exp,
          status: exp.status === "Arquivada" ? "Ativa" : "Arquivada",
        };
      }),
    );
  };

  const handleUpdateReferenceAmount = (expenseId: string, nextAmount: number) => {
    setRegisteredExpenses((prev) =>
      prev.map((exp) => (exp.id === expenseId ? { ...exp, referenceAmount: nextAmount } : exp)),
    );
    triggerSaveConfetti();
  };

  const supplierPurchaseCounts = (() => {
    const counts: Record<string, number> = {};
    const byName = new Map<string, string>();
    suppliers.forEach((s) => {
      byName.set(s.name.trim().toLowerCase(), s.id);
    });
    expenses.forEach((exp) => {
      const matchedId =
        exp.supplierId ||
        (exp.supplier ? byName.get(exp.supplier.trim().toLowerCase()) : undefined);
      if (matchedId) {
        counts[matchedId] = (counts[matchedId] || 0) + 1;
      }
    });
    return counts;
  })();

  const handleAddMaterial = (mat: Omit<MaterialItem, "id" | "purchaseHistory">) => {
    const newMat: MaterialItem = {
      ...mat,
      id: `mat-${Date.now()}`,
      purchaseHistory: [
        {
          id: `mp-${Date.now()}`,
          date: getTodayISO(),
          unitPrice: mat.purchasePrice,
          quantityRolls: Math.max(
            1,
            Math.round(mat.availableStockGrams / Math.max(1, mat.packageWeightGrams)),
          ),
          ...optionalField("supplierId", mat.supplierId),
          supplier: mat.supplier,
        },
      ],
    };
    setMaterials((prev) => [newMat, ...prev]);
    triggerSaveConfetti();
  };

  const handleAddProduct = (prod: Omit<ProductItem, "id">) => {
    setProducts((prev) => [{ ...prod, id: `prod-${Date.now()}` }, ...prev]);
    triggerSaveConfetti();
  };

  const handleUpdateProduct = (updated: ProductItem) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    triggerSaveConfetti();
  };

  const handleToggleProductStorefront = (productId: string) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, visibleInStorefront: !p.visibleInStorefront } : p,
      ),
    );
    triggerSaveConfetti();
  };

  const handleDeleteProduct = (productId: string) => {
    const isUsedInOrders = orders.some((o) => o.items.some((item) => item.productId === productId));
    if (isUsedInOrders) return;
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleRenameProductCategory = (oldName: string, newName: string) => {
    setProducts((prev) =>
      prev.map((p) => (p.category === oldName ? { ...p, category: newName } : p)),
    );
  };

  const productOrderCounts = orders.reduce<Record<string, number>>((acc, ord) => {
    const seen = new Set<string>();
    ord.items.forEach((item) => {
      if (item.productId && !seen.has(item.productId)) {
        seen.add(item.productId);
        acc[item.productId] = (acc[item.productId] || 0) + 1;
      }
    });
    return acc;
  }, {});

  const handleSaveCustomer = (
    data: Omit<CustomerItem, "id" | "createdAt">,
    editId?: string,
  ): CustomerItem => {
    if (editId) {
      let updatedCustomer: CustomerItem | undefined;
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== editId) return c;
          updatedCustomer = { ...c, ...data };
          return updatedCustomer;
        }),
      );
      // Sync cached customerName on linked orders
      setOrders((prev) =>
        prev.map((o) => (o.customerId === editId ? { ...o, customerName: data.name } : o)),
      );
      triggerSaveConfetti();
      return (
        updatedCustomer || {
          ...data,
          id: editId,
          createdAt: getTodayISO(),
        }
      );
    }

    const created: CustomerItem = {
      ...data,
      id: `cust-${Date.now()}`,
      createdAt: getTodayISO(),
    };
    setCustomers((prev) => [created, ...prev]);
    triggerSaveConfetti();
    return created;
  };

  const handleAddOrder = (order: Omit<OrderItem, "id" | "orderNumber">) => {
    const highestNum = orders.reduce((max, o) => {
      const n = Number(o.orderNumber.replace(/\D/g, ""));
      return Number.isFinite(n) && n > max ? n : max;
    }, 1054);
    setOrders((prev) => [
      {
        ...order,
        id: `ord-${Date.now()}`,
        orderNumber: `#${highestNum + 1}`,
      },
      ...prev,
    ]);
    triggerSaveConfetti();
  };

  const handleUpdateOrder = (updated: OrderItem) => {
    const previous = orders.find((o) => o.id === updated.id);
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    if (previous?.status !== "Concluído" && updated.status === "Concluído") {
      celebratePayment("order");
    } else {
      triggerSaveConfetti();
    }
  };

  const handleUpdateOrderStatus = (orderId: string, status: ManualOrderStatus) => {
    const previous = orders.find((o) => o.id === orderId);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...omitFields(o, "completedDate"),
              status,
              ...optionalField(
                "completedDate",
                status === "Concluído" ? o.completedDate || getTodayISO() : undefined,
              ),
            }
          : o,
      ),
    );
    if (previous?.status !== "Concluído" && status === "Concluído") {
      celebratePayment("order");
    }
  };

  const handleCompleteOrder = (
    orderId: string,
    completedDate: string,
    origin?: { x: number; y: number },
  ) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: "Concluído",
              completedDate,
            }
          : o,
      ),
    );
    celebratePayment("order", origin);
  };

  const handleDeleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
  };

  const handleActivateSiteTheme = (themeId: string) => {
    setManualSiteThemeId(themeId);
    triggerSaveConfetti();
  };

  const handleSaveSiteThemeSchedule = (themeId: string, schedule?: SiteThemeSchedule) => {
    setSiteThemes((prev) =>
      prev.map((theme) =>
        theme.id === themeId
          ? { ...omitFields(theme, "schedule"), ...optionalField("schedule", schedule) }
          : theme,
      ),
    );
    setThemeClock(new Date());
    triggerSaveConfetti();
  };

  const handleCreateCustomSiteTheme = (theme: SiteTheme) => {
    setSiteThemes((prev) => [...prev, theme]);
    triggerSaveConfetti();
  };

  const handleDeleteCustomSiteTheme = (themeId: string) => {
    setSiteThemes((prev) => prev.filter((t) => t.id !== themeId));
    if (manualSiteThemeId === themeId) {
      setManualSiteThemeId("default");
    }
  };

  const resolvedSiteTheme = resolveEffectiveSiteTheme(siteThemes, manualSiteThemeId, themeClock);

  const value: WorkspaceValue = {
    storefront: (
      <PublicSitePlaceholder
        brandName={settings.displayBrandName}
        siteTheme={resolvedSiteTheme.theme}
        products={products}
      />
    ),
    shell: {
      onNavigate: navigateToPage,
      onGoToSite: navigateToSite,
      brandName: settings.displayBrandName,
    },
    burst: confettiBurst,
    views: {
      dashboard: (
        <DashboardPage
          incomes={incomes}
          expenses={expenses}
          orders={orders}
          products={products}
          monthlyCashflow={INITIAL_MONTHLY_CASHFLOW}
          onNavigate={navigateToPage}
        />
      ),
      "financeiro-visao-geral": (
        <FinanceOverviewPage
          incomes={incomes}
          expenses={expenses}
          monthlyCashflow={INITIAL_MONTHLY_CASHFLOW}
          incomeCategories={settings.incomeCategories}
          expenseCategories={settings.expenseCategories}
          onNavigate={navigateToPage}
        />
      ),
      "financeiro-entradas": (
        <FinanceIncomesPage
          incomes={incomes}
          categories={settings.incomeCategories}
          onUpdateCategories={(next) =>
            setSettings((prev) => ({ ...prev, incomeCategories: next }))
          }
          onAddIncome={handleAddIncome}
          onUpdateIncome={handleUpdateIncome}
          onDeleteIncome={handleDeleteIncome}
          onTogglePaid={handleToggleIncomePaid}
          onSaveCelebrate={triggerSaveConfetti}
        />
      ),
      "financeiro-saidas": (
        <FinanceExpensesPage
          expenses={expenses}
          registeredExpenses={registeredExpenses}
          suppliers={suppliers}
          categories={settings.expenseCategories}
          onUpdateCategories={(next) =>
            setSettings((prev) => ({ ...prev, expenseCategories: next }))
          }
          onSaveSupplier={handleSaveSupplier}
          onToggleSupplierStatus={handleToggleSupplierStatus}
          onAddExpense={handleAddExpense}
          onUpdateExpense={handleUpdateExpense}
          onDeleteExpense={handleDeleteExpense}
          onToggleExpensePaid={handleToggleExpensePaid}
          onSaveExpenseTemplate={handleSaveExpenseTemplate}
          onRegisterPayment={handleRegisterPayment}
          onToggleArchiveExpense={handleToggleArchiveExpense}
          onUpdateReferenceAmount={handleUpdateReferenceAmount}
          onSaveCelebrate={triggerSaveConfetti}
        />
      ),
      calculadora: <CalculatorPage onSaveCelebrate={triggerSaveConfetti} />,
      materiais: (
        <MaterialsPage
          materials={materials}
          suppliers={suppliers}
          supplierPurchaseCounts={supplierPurchaseCounts}
          onAddMaterial={handleAddMaterial}
          onSaveSupplier={handleSaveSupplier}
        />
      ),
      produtos: (
        <ProductsPage
          products={products}
          categories={settings.productCategories}
          productOrderCounts={productOrderCounts}
          onUpdateCategories={(next) =>
            setSettings((prev) => ({ ...prev, productCategories: next }))
          }
          onRenameCategory={handleRenameProductCategory}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onToggleStorefrontVisibility={handleToggleProductStorefront}
          onDeleteProduct={handleDeleteProduct}
          onSaveCelebrate={triggerSaveConfetti}
        />
      ),
      pedidos: (
        <OrdersPage
          orders={orders}
          customers={customers}
          products={products}
          onSaveCustomer={handleSaveCustomer}
          onAddOrder={handleAddOrder}
          onUpdateOrder={handleUpdateOrder}
          onUpdateStatus={handleUpdateOrderStatus}
          onCompleteOrder={handleCompleteOrder}
          onDeleteOrder={handleDeleteOrder}
        />
      ),
      relatorios: (
        <ReportsPage
          monthlyCashflow={INITIAL_MONTHLY_CASHFLOW}
          registeredExpenses={registeredExpenses}
          products={products}
        />
      ),
      configuracoes: (
        <SettingsPage
          settings={settings}
          onUpdateSettings={setSettings}
          onSaveCelebrate={triggerSaveConfetti}
          products={products}
          siteThemes={siteThemes}
          activeSiteTheme={resolvedSiteTheme.theme}
          activeSiteThemeSource={resolvedSiteTheme.source}
          manualSiteThemeId={manualSiteThemeId}
          onActivateSiteTheme={handleActivateSiteTheme}
          onSaveSiteThemeSchedule={handleSaveSiteThemeSchedule}
          onCreateCustomSiteTheme={handleCreateCustomSiteTheme}
          onDeleteCustomSiteTheme={handleDeleteCustomSiteTheme}
        />
      ),
    },
  };
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
