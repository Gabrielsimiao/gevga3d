import type { BusinessSettings, CustomerItem, ExpenseEntry, IncomeEntry, MaterialItem, OrderItem, ProductItem, RegisteredExpense, SiteTheme, SupplierItem } from './types';
import { INITIAL_SETTINGS } from './data/defaultSettings';
import { INITIAL_SITE_THEMES } from './data/siteThemes';
import type { Json } from '@/integrations/supabase/types';

export const WORKSPACE_TABLES = ['suppliers', 'customers', 'materials', 'products', 'registered_expenses', 'orders', 'incomes', 'expenses', 'material_purchases', 'order_items', 'registered_expense_payments', 'site_themes', 'business_settings'] as const;
export type WorkspaceTable = typeof WORKSPACE_TABLES[number];
export type DbRow = Record<string, Json>;
export type DbSnapshot = Record<WorkspaceTable, DbRow[]>;
export interface WorkspaceState {
  suppliers: SupplierItem[]; customers: CustomerItem[]; materials: MaterialItem[]; products: ProductItem[];
  registeredExpenses: RegisteredExpense[]; orders: OrderItem[]; incomes: IncomeEntry[]; expenses: ExpenseEntry[];
  settings: BusinessSettings; siteThemes: SiteTheme[]; manualSiteThemeId: string;
}
export function emptySnapshot(): DbSnapshot {
  return {suppliers:[],customers:[],materials:[],products:[],registered_expenses:[],orders:[],incomes:[],expenses:[],material_purchases:[],order_items:[],registered_expense_payments:[],site_themes:[],business_settings:[]};
}
const snake = (key: string) => key === 'supplier' ? 'supplier_name' : key.replace(/[A-Z]/g, c => `_${c.toLowerCase()}`);
const camel = (key: string) => key === 'supplier_name' ? 'supplier' : key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
export function decodeRow(row: DbRow): Record<string, unknown> {
  return Object.fromEntries(Object.entries(row).filter(([k,v]) => !['user_id','updated_at','revision'].includes(k) && v !== null).map(([k,v]) => [camel(k),v]));
}
export function decodeWorkspace(rows: DbSnapshot): WorkspaceState {
  const settingsRow = rows.business_settings[0];
  const userPrefix = typeof settingsRow?.['user_id'] === 'string' ? `${settingsRow['user_id']}:` : '';
  const themeId = (id: string) => userPrefix && id.startsWith(userPrefix) ? id.slice(userPrefix.length) : id;
  const decodedSettings = settingsRow ? decodeRow(settingsRow) : {};
  const group = (items: DbRow[], key: string) => {
    const grouped = new Map<Json, DbRow[]>();
    for (const item of items) {
      const parent = item[key];
      if (parent === undefined) continue;
      const rows = grouped.get(parent) ?? [];
      rows.push(item); grouped.set(parent, rows);
    }
    return grouped;
  };
  const purchases = group(rows.material_purchases, 'material_id');
  const orderItems = group(rows.order_items, 'order_id');
  const payments = group(rows.registered_expense_payments, 'registered_expense_id');
  return {
    suppliers: rows.suppliers.map(r => decodeRow(r) as unknown as SupplierItem),
    customers: rows.customers.map(r => decodeRow(r) as unknown as CustomerItem),
    products: rows.products.map(r => decodeRow(r) as unknown as ProductItem),
    incomes: rows.incomes.map(r => decodeRow(r) as unknown as IncomeEntry),
    expenses: rows.expenses.map(r => decodeRow(r) as unknown as ExpenseEntry),
    materials: rows.materials.map(r => ({...decodeRow(r), purchaseHistory: (purchases.get(r['id'] ?? null) ?? []).map(decodeRow)}) as unknown as MaterialItem),
    orders: rows.orders.map(r => ({...decodeRow(r), customerId: r['customer_id'] ?? '', items: (orderItems.get(r['id'] ?? null) ?? []).map(decodeRow)}) as unknown as OrderItem),
    registeredExpenses: rows.registered_expenses.map(r => ({...decodeRow(r), lastPaidDate: r['last_paid_date'] ?? '', history: (payments.get(r['id'] ?? null) ?? []).map(decodeRow)}) as unknown as RegisteredExpense),
    settings: {...INITIAL_SETTINGS,...decodedSettings} as BusinessSettings,
    siteThemes: rows.site_themes.length ? rows.site_themes.map(r => ({...decodeRow(r),id: themeId(String(r['id']))}) as unknown as SiteTheme) : INITIAL_SITE_THEMES,
    manualSiteThemeId: themeId(String(settingsRow?.['active_site_theme_id'] ?? 'default')),
  };
}
export function createWorkspaceEncoder() {
  const ids = new Map<string,string>();
  const uuid = (id: string) => {
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return id;
    const existing = ids.get(id);
    if (existing) return existing;
    const value = crypto.randomUUID(); ids.set(id,value); return value;
  };
  const encode = (obj: object, omitted: string[] = []): DbRow => Object.fromEntries(Object.entries(obj).filter(([k]) => !omitted.includes(k)).map(([k,v]) => {
    const value = v === undefined || (v === '' && (k.endsWith('Date') || k.endsWith('Id'))) ? null : v;
    return [snake(k), typeof value === 'string' && (k === 'id' || k.endsWith('Id')) ? uuid(value) : value];
  })) as DbRow;
  return (state: WorkspaceState,userId: string): DbSnapshot => {
    const rows = emptySnapshot();
    for (const t of ['suppliers','customers','products','orders','materials','incomes','expenses'] as const) {
      rows[t] = state[t].map(item => encode(item,['items','purchaseHistory']));
    }
    rows.registered_expenses = state.registeredExpenses.map(item => encode(item,['history']));
    rows.order_items = state.orders.flatMap(order => order.items.map(item => ({...encode(item),order_id:uuid(order.id)})));
    rows.material_purchases = state.materials.flatMap(mat => mat.purchaseHistory.map(item => ({...encode(item),material_id:uuid(mat.id)})));
    rows.registered_expense_payments = state.registeredExpenses.flatMap(exp => exp.history.map(item => ({...encode(item),registered_expense_id:uuid(exp.id)})));
    rows.business_settings = [{...encode(state.settings),id:userId, active_site_theme_id:`${userId}:${state.manualSiteThemeId}`}];
    rows.site_themes = state.siteThemes.map(theme => ({...encode(theme,['id']),id:`${userId}:${theme.id}`}));
    // Optional suppliers use the schema's empty-string representation, never null.
    for (const table of ['materials','expenses','registered_expenses','material_purchases','registered_expense_payments'] as const) {
      rows[table] = rows[table].map(row => ({...row, supplier_name: row['supplier_name'] ?? ''}));
    }
    return rows;
  };
}
export function diffSnapshots(previous: DbSnapshot,next: DbSnapshot) {
  const changes: Record<string,{upsert:DbRow[];delete:string[]}> = {};
  for (const t of WORKSPACE_TABLES) {
    const old = new Map(previous[t].map(r => [String(r['id']),r]));
    const current = new Map(next[t].map(r => [String(r['id']),r]));
    const upsert = next[t].filter(r => JSON.stringify(old.get(String(r['id']))) !== JSON.stringify(r)).map(r=>{
      const before=old.get(String(r['id']));
      const cleared=Object.fromEntries(Object.keys(before ?? {}).filter(k=>!Object.hasOwn(r,k) && !['created_at','updated_at','user_id'].includes(k)).map(k=>[k,null]));
      return {...cleared,...r};
    });
    const deleted = [...old.keys()].filter(id => !current.has(id));
    if (upsert.length || deleted.length) changes[t] = {upsert,delete:deleted};
  }
  return changes;
}
export function publicProduct(row: DbRow): ProductItem {
  const { productionCost: _ignored, ...safe } = decodeRow(row);
  return {...safe, productionCost:0} as unknown as ProductItem;
}