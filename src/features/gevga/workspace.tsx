import { optionalField, omitFields } from "@/features/gevga/utils/optional";
import React, { createContext, useContext, useEffect, useState, useRef, useCallback, useMemo, lazy, Suspense } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { AppShell, PAGE_META } from "./components/layout/AppShell";
import { ConfettiBurst, MoneyConfettiOverlay } from "./components/ui/MoneyConfettiOverlay";
import { INITIAL_SETTINGS } from "./data/defaultSettings";
const DashboardPage = lazy(() => import("./screens/DashboardPage").then(module => ({ default: module.DashboardPage })));
const FinanceOverviewPage = lazy(() => import("./screens/FinanceOverviewPage").then(module => ({ default: module.FinanceOverviewPage })));
const FinanceIncomesPage = lazy(() => import("./screens/FinanceIncomesPage").then(module => ({ default: module.FinanceIncomesPage })));
const FinanceExpensesPage = lazy(() => import("./screens/FinanceExpensesPage").then(module => ({ default: module.FinanceExpensesPage })));
const CalculatorPage = lazy(() => import("./screens/CalculatorPage").then(module => ({ default: module.CalculatorPage })));
const MaterialsPage = lazy(() => import("./screens/MaterialsPage").then(module => ({ default: module.MaterialsPage })));
const ProductsPage = lazy(() => import("./screens/ProductsPage").then(module => ({ default: module.ProductsPage })));
const OrdersPage = lazy(() => import("./screens/OrdersPage").then(module => ({ default: module.OrdersPage })));
const ReportsPage = lazy(() => import("./screens/ReportsPage").then(module => ({ default: module.ReportsPage })));
const SettingsPage = lazy(() => import("./screens/SettingsPage").then(module => ({ default: module.SettingsPage })));
import { PublicSitePlaceholder } from "./screens/PublicSitePlaceholder";
import { AppRoute, getPathForPage, parsePathname } from "./utils/routing";
import { getTodayISO } from "./utils/format";
import {
  applyAppearanceToDocument,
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

import { useServerFn } from '@tanstack/react-start';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { saveWorkspace } from './workspace.functions';
import { revokePanelSession } from './login.functions';
import { storefrontQuery } from './queries';
import { createWorkspaceEncoder, decodeWorkspace, decodeRow, diffSnapshots, publicProduct, emptySnapshot, WORKSPACE_TABLES, type DbSnapshot, type WorkspaceState } from './persistence';
import { updateMaterial, deleteMaterial } from './utils/material-management';
import { debitMaterial } from './utils/material-consumption';
import { monthlyCashflow } from './utils/cashflow';

interface WorkspaceValue {
  ready: boolean;
  readyUserId: string;
  saving: boolean;
  loadData: (data: {rows: DbSnapshot; revision:number;userId:string}) => void;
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
  const revoke=useServerFn(revokePanelSession);
  const navigate=useNavigate();
  async function logout() {
    try {await revoke();await supabase.auth.signOut();await navigate({to:'/adm'});}
    catch {toast.error('Não foi possível sair. Tente novamente.');}
  }
  return (
    <>
      <MoneyConfettiOverlay burst={workspace.burst} />
      <AppShell activePage={page} {...workspace.shell}>
        <div className="flex items-center justify-end gap-3 mb-3">
          <span role="status" className="text-xs text-muted-foreground">{workspace.saving?'Salvando…':''}</span>
          <Button variant="ghost" size="sm" disabled={workspace.saving} onClick={()=>void logout()}><LogOut/>Sair</Button>
        </div>
        <Suspense fallback={<div role="status" className="py-8 text-center text-muted-foreground">Carregando…</div>}>{workspace.views[page]}</Suspense>
      </AppShell>
    </>
  );
}
export function StorefrontScreen() {
  const {data}=useSuspenseQuery(storefrontQuery);
  const defaultTheme=INITIAL_SITE_THEMES.find(t=>t.isDefault) ?? INITIAL_SITE_THEMES[0];
  if(!defaultTheme) throw new Error('Tema padrão ausente.');
  const decoded=data.settings?.['id'] ? decodeRow(data.settings) : null;
  const theme=decoded ? {...defaultTheme,...decoded} as SiteTheme : defaultTheme;
  return <PublicSitePlaceholder brandName={String(data.settings?.['display_brand_name'] ?? INITIAL_SETTINGS.displayBrandName)} siteTheme={theme} products={data.products.map(publicProduct)}/>;
}
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  // The provider keeps screen state alive; authenticated loaders hydrate it from Supabase.
  const [incomes, setIncomes] = useState<IncomeEntry[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [registeredExpenses, setRegisteredExpenses] = useState<RegisteredExpense[]>(
    [],
  );
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>(() => ({
    ...INITIAL_SETTINGS,
  }));
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);

  const [siteThemes, setSiteThemes] = useState<SiteTheme[]>(INITIAL_SITE_THEMES);
  const [manualSiteThemeId, setManualSiteThemeId] = useState<string>("default");
  const [themeClock, setThemeClock] = useState<Date>(() => new Date());
  const [confettiBurst, setConfettiBurst] = useState<ConfettiBurst | null>(null);
  const [readyUserId,setReadyUserId]=useState('');
  const [saving,setSaving]=useState(false);
  const encoder=useRef(createWorkspaceEncoder());
  const baseline=useRef<DbSnapshot|null>(null);
  const confirmed=useRef<WorkspaceState|null>(null);
  const revision=useRef(0);
  const loadedSettings=useRef(false);
  const loadedThemes=useRef(false);
  const savingRef=useRef(false);
  const save=useServerFn(saveWorkspace);
  const queryClient=useQueryClient();
  const router=useRouter();
  const applyState=useCallback((state:WorkspaceState)=>{
    setSuppliers(state.suppliers);setCustomers(state.customers);setMaterials(state.materials);setProducts(state.products);
    setRegisteredExpenses(state.registeredExpenses);setOrders(state.orders);setIncomes(state.incomes);setExpenses(state.expenses);
    setSettings(state.settings);setSiteThemes(state.siteThemes);setManualSiteThemeId(state.manualSiteThemeId);
  },[]);
  const loadData=useCallback((data:{rows:DbSnapshot;revision:number;userId:string})=>{
    if(savingRef.current) return;
    const owner = baseline.current?.business_settings[0]?.['id'];
    if (owner === data.userId && data.revision <= revision.current) return;
    const state=decodeWorkspace(data.rows);
    encoder.current=createWorkspaceEncoder();
    baseline.current=encoder.current(state,data.userId);confirmed.current=state;revision.current=data.revision;
    loadedSettings.current=data.rows.business_settings.length>0;loadedThemes.current=data.rows.site_themes.length>0;
    applyState(state);setReadyUserId(data.userId);
  },[applyState]);
  useEffect(()=>{
    const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{
      if(event!=='SIGNED_IN' && event!=='SIGNED_OUT' && event!=='USER_UPDATED') return;
      if(event==='SIGNED_OUT') {
        baseline.current=null;confirmed.current=null;setReadyUserId('');
        applyState(decodeWorkspace(emptySnapshot()));
        queryClient.removeQueries({queryKey:['workspace']});
      } else void queryClient.invalidateQueries({queryKey:['workspace']});
      void router.invalidate();
    });
    return ()=>subscription.unsubscribe();
  },[applyState,queryClient,router]);
  const currentState = useMemo<WorkspaceState>(() => ({suppliers,customers,materials,products,registeredExpenses,orders,incomes,expenses,settings,siteThemes,manualSiteThemeId}), [suppliers,customers,materials,products,registeredExpenses,orders,incomes,expenses,settings,siteThemes,manualSiteThemeId]);
  useEffect(()=>{
    if(!readyUserId || !baseline.current || savingRef.current) return;
    const timer=window.setTimeout(()=>{
      if (!baseline.current || savingRef.current) return;
      const snapshot=encoder.current(currentState,readyUserId);
      const changes=diffSnapshots(baseline.current,snapshot);
      if(!Object.keys(changes).length) return;
      // Default configuration is saved with the first explicit user change, never during initial loading.
      if(!loadedSettings.current) changes['business_settings']={upsert:snapshot.business_settings,delete:[]};
      if(!loadedThemes.current) changes['site_themes']={upsert:snapshot.site_themes,delete:[]};
      savingRef.current=true;setSaving(true);
      void save({data:{revision:revision.current,changes}}).then(result=>{
        baseline.current=snapshot;confirmed.current=currentState;revision.current=result.revision;
        loadedSettings.current=true;loadedThemes.current=true;
        const cachedRows=emptySnapshot();
        for(const table of WORKSPACE_TABLES) cachedRows[table]=snapshot[table].map(row=>({...row,user_id:readyUserId}));
        const cachedSettings=cachedRows.business_settings[0];
        if(cachedSettings) cachedSettings['revision']=result.revision;
        queryClient.setQueryData(['workspace',readyUserId],{rows:cachedRows,revision:result.revision,userId:readyUserId});
        void queryClient.invalidateQueries({queryKey:['storefront']});

      }).catch(error=>{
        if(confirmed.current) applyState(confirmed.current);
        toast.error(error instanceof Error?error.message:'Não foi possível salvar.');
      }).finally(()=>{savingRef.current=false;setSaving(false);});
    },600);
    return ()=>window.clearTimeout(timer);
  },[currentState,readyUserId,saving,save,queryClient,applyState]);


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
      setThemeClock(prev => prev.toISOString().slice(0,10) === now.toISOString().slice(0,10) ? prev : now);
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
    setIncomes((prev) => [{ ...entry, id: crypto.randomUUID() }, ...prev]);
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
    setExpenses((prev) => [{ ...entry, id: crypto.randomUUID() }, ...prev]);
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
      id: crypto.randomUUID(),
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
    const entryId = crypto.randomUUID();
    const registered=registeredExpenses.find(exp=>exp.id===expenseId);
    if(!registered) return;
    const expenseName = registered.name;
    const expenseCategory = registered.category;
    let expenseSupplierId = payment.supplierId;
    let expenseSupplier = payment.supplier || "";

    setRegisteredExpenses((prev) =>
      prev.map((exp) => {
        if (exp.id !== expenseId) return exp;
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
      id: crypto.randomUUID(),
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

  const supplierPurchaseCounts = useMemo(() => {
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
  }, [suppliers, expenses]);

  const handleAddMaterial = (mat: Omit<MaterialItem, "id" | "purchaseHistory">) => {
    const newMat: MaterialItem = {
      ...mat,
      id: crypto.randomUUID(),
      purchaseHistory: [
        {
          id: crypto.randomUUID(),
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

  const handleUpdateMaterial = (material: MaterialItem) => {
    setMaterials((prev) => updateMaterial(prev, material));
    triggerSaveConfetti();
  };

  const handleDeleteMaterial = (materialId: string) => {
    setMaterials((prev) => deleteMaterial(prev, materialId));
  };

  const handleDebitMaterial = (materialId: string, reason: string, grams: number) => {
    const id = crypto.randomUUID();
    const date = new Date().toISOString();
    setMaterials(prev => prev.map(material => material.id === materialId
      ? debitMaterial(material, reason, grams, id, date)
      : material));
  };

  const handleAddProduct = (prod: Omit<ProductItem, "id">) => {
    setProducts((prev) => [{ ...prod, id: crypto.randomUUID() }, ...prev]);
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

  const productOrderCounts = useMemo(() => orders.reduce<Record<string, number>>((acc, ord) => {
    const seen = new Set<string>();
    ord.items.forEach((item) => {
      if (item.productId && !seen.has(item.productId)) {
        seen.add(item.productId);
        acc[item.productId] = (acc[item.productId] || 0) + 1;
      }
    });
    return acc;
  }, {}), [orders]);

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
      setIncomes((prev) => prev.map((entry) =>
        entry.customerId === editId ? { ...entry, customerName: data.name } : entry,
      ));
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
      id: crypto.randomUUID(),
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
    }, 0);
    setOrders((prev) => [
      {
        ...order,
        id: crypto.randomUUID(),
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
  const cashflow=useMemo(() => monthlyCashflow(incomes,expenses,themeClock), [incomes,expenses,themeClock]);

  const value: WorkspaceValue = {
    ready:!!readyUserId, readyUserId, saving, loadData,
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
          monthlyCashflow={cashflow}
          now={themeClock}
          onNavigate={navigateToPage}
        />
      ),
      "financeiro-visao-geral": (
        <FinanceOverviewPage
          now={themeClock}
          incomes={incomes}
          expenses={expenses}
          monthlyCashflow={cashflow}
          incomeCategories={settings.incomeCategories}
          expenseCategories={settings.expenseCategories}
          onNavigate={navigateToPage}
        />
      ),
      "financeiro-entradas": (
        <FinanceIncomesPage
          now={themeClock}
          incomes={incomes}
          customers={customers}
          onSaveCustomer={handleSaveCustomer}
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
          now={themeClock}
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
          onUpdateMaterial={handleUpdateMaterial}
          onDeleteMaterial={handleDeleteMaterial}
          onDebitMaterial={handleDebitMaterial}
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
          monthlyCashflow={cashflow}
          registeredExpenses={registeredExpenses}
          orders={orders}
          expenses={expenses}
          now={themeClock}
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
