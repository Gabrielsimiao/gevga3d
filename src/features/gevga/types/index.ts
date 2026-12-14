export type PageId =
  | "dashboard"
  | "financeiro-visao-geral"
  | "financeiro-entradas"
  | "financeiro-saidas"
  | "calculadora"
  | "materiais"
  | "produtos"
  | "pedidos"
  | "relatorios"
  | "configuracoes";

export type PeriodFilter = "este-mes" | "mes-anterior" | "ultimos-3-meses" | "personalizado";

export type PaymentMethod =
  | "Pix"
  | "Cartão de Crédito"
  | "Cartão de Débito"
  | "Boleto Bancário"
  | "Transferência"
  | "Dinheiro";

export interface IncomeEntry {
  id: string;
  customerId?: string;
  customerName?: string;
  description: string;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes?: string;
  isPaid: boolean;
  paidDate?: string; // YYYY-MM-DD
}

export type SupplierStatus = "Ativo" | "Inativo";

export interface SupplierItem {
  id: string;
  name: string;
  phone: string;
  contactName?: string;
  document?: string; // CPF ou CNPJ
  email?: string;
  notes?: string;
  status: SupplierStatus;
  createdAt: string; // YYYY-MM-DD
}

export interface ExpenseEntry {
  id: string;
  description: string;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  supplierId?: string;
  supplier?: string;
  paymentMethod: PaymentMethod;
  notes?: string;
  registeredExpenseId?: string;
  isPaid: boolean;
  paidDate?: string; // YYYY-MM-DD
}

export type FrequencyType = "Mensal" | "Sob demanda" | "Bimestral" | "Anual" | "Eventual";

export interface RegisteredExpensePayment {
  id: string;
  date: string;
  amount: number;
  supplierId?: string;
  supplier?: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface RegisteredExpense {
  id: string;
  name: string;
  category: string;
  supplierId?: string;
  supplier: string;
  frequency: FrequencyType;
  referenceAmount: number;
  lastPaidAmount: number;
  lastPaidDate: string;
  status: "Ativa" | "Inativa" | "Arquivada";
  history: RegisteredExpensePayment[];
}

export type FilamentType = "PLA" | "PETG" | "ABS" | "TPU" | "Resina" | "ASA";

export interface MaterialPurchaseRecord {
  id: string;
  date: string;
  unitPrice: number;
  quantityRolls: number;
  supplierId?: string;
  supplier: string;
  notes?: string;
}

export interface MaterialConsumptionRecord {
  id: string;
  date: string;
  reason: string;
  grams: number;
}

export interface MaterialItem {
  id: string;
  name: string;
  filamentType: FilamentType;
  colorName: string;
  colorHex: string;
  packageWeightGrams: number;
  purchasePrice: number;
  supplierId?: string;
  supplier: string;
  availableStockGrams: number;
  minStockGrams: number;
  purchaseHistory: MaterialPurchaseRecord[];
  consumptionHistory?: MaterialConsumptionRecord[];
}

export type ProductStatus = "Ativo" | "Sob encomenda" | "Inativo";

export interface ProductItem {
  id: string;
  name: string;
  imageUrl?: string;
  description: string;
  category: string;
  material?: string;
  availableColors?: string[];
  productionCost: number;
  salePrice: number;
  status: ProductStatus;
  visibleInStorefront: boolean;
  estimatedPrintTime: string;
  weightGrams: number;
}

export type ManualOrderStatus = "Pendente" | "Em produção" | "Concluído";

export type OrderStatus = ManualOrderStatus;

export type EffectiveOrderStatus = ManualOrderStatus | "Atrasado";

export interface CustomerItem {
  id: string;
  name: string;
  phone: string;
  notes?: string;
  createdAt: string; // YYYY-MM-DD
}

export interface OrderProductItem {
  id: string;
  productId?: string;
  productName: string;
  origin: "catalog" | "manual";
  quantity: number;
}

export interface OrderItem {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  items: OrderProductItem[];
  totalValue: number;
  date: string; // YYYY-MM-DD (Data do pedido)
  deliveryDate: string; // YYYY-MM-DD (Data prevista de entrega)
  completedDate?: string; // YYYY-MM-DD (Data de conclusão)
  status: ManualOrderStatus;
  notes?: string;
}

export interface MonthlyCashflowPoint {
  month: string;
  entradas: number;
  saidas: number;
}

export type ThemeMode = "light" | "dark" | "auto";

export type IconStyle = "outline" | "filled" | "duotone";

export interface CategoryItem {
  name: string;
  color: string;
}

export interface BusinessSettings {
  displayBrandName: string;
  currency: "BRL" | "USD";
  dateFormat: "DD/MM/YYYY" | "YYYY-MM-DD";
  defaultWeightUnit: "g" | "kg";
  lowStockAlertGrams: number;
  accentColor: "blue" | "slate" | "indigo";
  theme: ThemeMode;
  iconStyle: IconStyle;
  incomeCategories: CategoryItem[];
  expenseCategories: CategoryItem[];
  productCategories: CategoryItem[];
}

export type SiteThemeMotif =
  | "default"
  | "natal"
  | "black-friday"
  | "pascoa"
  | "namorados"
  | "maes"
  | "pais"
  | "halloween"
  | "custom";

export type SiteThemeButtonShape = "rounded-xl" | "rounded-full" | "rounded-md";

export type SiteThemeSectionStyle = "clean" | "framed" | "editorial";

export interface SiteThemePalette {
  pageBg: string;
  surfaceBg: string;
  surfaceMutedBg: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  accent: string;
  heroBg: string;
  heroText: string;
  heroMuted: string;
  promoBg: string;
  promoText: string;
  footerBg: string;
  footerText: string;
  isDark: boolean;
}

export interface SiteThemeSchedule {
  enabled: boolean;
  startAt: string; // YYYY-MM-DDTHH:mm
  endAt: string; // YYYY-MM-DDTHH:mm
}

export interface SiteTheme {
  id: string;
  name: string;
  description: string;
  isDefault?: boolean;
  isCustom?: boolean;
  previewImageUrl?: string;
  promoHighlight: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaLabel: string;
  highlightTitle: string;
  highlightDescription: string;
  palette: SiteThemePalette;
  buttonShape: SiteThemeButtonShape;
  sectionStyle: SiteThemeSectionStyle;
  decorativeMotif: SiteThemeMotif;
  schedule?: SiteThemeSchedule;
}
