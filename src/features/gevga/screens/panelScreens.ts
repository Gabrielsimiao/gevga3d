import { lazy } from "react";
import type { PageId } from "../types";

export const PANEL_PAGE_IDS = [
  "dashboard",
  "financeiro-visao-geral",
  "financeiro-entradas",
  "financeiro-saidas",
  "calculadora",
  "materiais",
  "produtos",
  "pedidos",
  "relatorios",
  "configuracoes",
] as const satisfies readonly PageId[];

const screenLoaders = {
  dashboard: () => import("./DashboardPage"),
  "financeiro-visao-geral": () => import("./FinanceOverviewPage"),
  "financeiro-entradas": () => import("./FinanceIncomesPage"),
  "financeiro-saidas": () => import("./FinanceExpensesPage"),
  calculadora: () => import("./CalculatorPage"),
  materiais: () => import("./MaterialsPage"),
  produtos: () => import("./ProductsPage"),
  pedidos: () => import("./OrdersPage"),
  relatorios: () => import("./ReportsPage"),
  configuracoes: () => import("./SettingsPage"),
} satisfies Record<PageId, () => Promise<unknown>>;

export const DashboardPage = lazy(async () => ({
  default: (await screenLoaders.dashboard()).DashboardPage,
}));
export const FinanceOverviewPage = lazy(async () => ({
  default: (await screenLoaders["financeiro-visao-geral"]()).FinanceOverviewPage,
}));
export const FinanceIncomesPage = lazy(async () => ({
  default: (await screenLoaders["financeiro-entradas"]()).FinanceIncomesPage,
}));
export const FinanceExpensesPage = lazy(async () => ({
  default: (await screenLoaders["financeiro-saidas"]()).FinanceExpensesPage,
}));
export const CalculatorPage = lazy(async () => ({
  default: (await screenLoaders.calculadora()).CalculatorPage,
}));
export const MaterialsPage = lazy(async () => ({
  default: (await screenLoaders.materiais()).MaterialsPage,
}));
export const ProductsPage = lazy(async () => ({
  default: (await screenLoaders.produtos()).ProductsPage,
}));
export const OrdersPage = lazy(async () => ({
  default: (await screenLoaders.pedidos()).OrdersPage,
}));
export const ReportsPage = lazy(async () => ({
  default: (await screenLoaders.relatorios()).ReportsPage,
}));
export const SettingsPage = lazy(async () => ({
  default: (await screenLoaders.configuracoes()).SettingsPage,
}));

export function preloadPanelScreen(page: PageId) {
  void screenLoaders[page]().catch(() => undefined);
}
