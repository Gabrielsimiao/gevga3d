import type { BusinessSettings } from "../types";

export const INITIAL_SETTINGS: BusinessSettings = {
  displayBrandName: "GEVGA 3D",
  currency: "BRL",
  dateFormat: "DD/MM/YYYY",
  defaultWeightUnit: "g",
  lowStockAlertGrams: 800,
  accentColor: "blue",
  theme: "light",
  iconStyle: "filled",
  incomeCategories: [
    { name: "Venda de Produtos", color: "#10B981" },
    { name: "Encomendas B2B", color: "#2563EB" },
    { name: "Prototipagem", color: "#8B5CF6" },
    { name: "Serviços 3D", color: "#06B6D4" },
    { name: "Outros", color: "#64748B" },
  ],
  expenseCategories: [
    { name: "Filamentos", color: "#2563EB" },
    { name: "Energia Elétrica", color: "#F59E0B" },
    { name: "Embalagens", color: "#EA580C" },
    { name: "Manutenção", color: "#E11D48" },
    { name: "Ferramentas", color: "#6366F1" },
    { name: "Internet e Softwares", color: "#06B6D4" },
    { name: "Estrutura e Aluguel", color: "#8B5CF6" },
    { name: "Outros Materiais", color: "#64748B" },
  ],
  productCategories: [
    { name: "Organização", color: "#2563EB" },
    { name: "Setup e Escritório", color: "#6366F1" },
    { name: "Decoração", color: "#10B981" },
    { name: "Acessórios", color: "#06B6D4" },
    { name: "Personalizados", color: "#8B5CF6" },
    { name: "Utilidades", color: "#F59E0B" },
    { name: "Outros", color: "#64748B" },
  ],
};
