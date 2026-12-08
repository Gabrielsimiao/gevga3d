import { Button } from "@/components/ui/button";
import React, { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Box,
  Calculator,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Globe,
  Layers,
  LayoutDashboard,
  Menu,
  Package,
  Settings,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { PageId } from "../../types";

interface PageMeta {
  title: string;
  description: string;
  section: string;
}

export const PAGE_META: Record<PageId, PageMeta> = {
  dashboard: {
    title: "Dashboard",
    description: "Visão geral do desempenho financeiro, pedidos e produção do negócio.",
    section: "Visão Geral",
  },
  "financeiro-visao-geral": {
    title: "Financeiro — Visão geral",
    description: "Saldo, entradas, saídas, resultado e distribuição por categoria.",
    section: "Financeiro",
  },
  "financeiro-entradas": {
    title: "Entradas",
    description: "Controle e cadastro de receitas, encomendas e vendas realizadas.",
    section: "Financeiro",
  },
  "financeiro-saidas": {
    title: "Saídas",
    description:
      "Gastos realizados, despesas recorrentes e histórico completo de pagamentos e preços.",
    section: "Financeiro",
  },
  calculadora: {
    title: "Calculadora 3D",
    description: "Estrutura visual para composição de custos e preço sugerido de peças impressas.",
    section: "Precificação",
  },
  materiais: {
    title: "Materiais e Filamentos",
    description: "Controle de estoque de filamentos, fornecedores e histórico de compras.",
    section: "Produção",
  },
  produtos: {
    title: "Produtos",
    description: "Catálogo de peças impressas em 3D com custo de produção e preço de venda.",
    section: "Catálogo",
  },
  pedidos: {
    title: "Pedidos",
    description: "Acompanhamento da fila de produção, prazos e status de entrega.",
    section: "Operação",
  },
  relatorios: {
    title: "Relatórios",
    description: "Análises financeiras, variação de preços e ranking dos produtos mais vendidos.",
    section: "Análises",
  },
  configuracoes: {
    title: "Configurações",
    description: "Aparência e preferências do sistema.",
    section: "Sistema",
  },
};

interface AppShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onGoToSite?: () => void;
  brandName: string;
  headerActions?: React.ReactNode;
  mobilePrimaryAction?: React.ReactNode;
  children: React.ReactNode;
}

const FINANCE_SUBPAGES: {
  id: PageId;
  label: string;
  shortLabel: string;
  icon: React.ElementType;
}[] = [
  { id: "financeiro-visao-geral", label: "Visão geral", shortLabel: "Visão geral", icon: Wallet },
  { id: "financeiro-entradas", label: "Entradas", shortLabel: "Entradas", icon: TrendingUp },
  { id: "financeiro-saidas", label: "Saídas", shortLabel: "Saídas", icon: TrendingDown },
];

export function AppShell({
  activePage,
  onNavigate,
  onGoToSite,
  brandName,
  headerActions,
  mobilePrimaryAction,
  children,
}: AppShellProps) {
  const isFinancePage = activePage.startsWith("financeiro-");
  const [financeExpanded, setFinanceExpanded] = useState<boolean>(true);
  const [mobileMoreOpen, setMobileMoreOpen] = useState<boolean>(false);
  const mobileScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mobileScrollRef.current) {
      mobileScrollRef.current.scrollTop = 0;
    }
  }, [activePage]);

  const meta = PAGE_META[activePage];

  const handleMobileNav = (page: PageId) => {
    onNavigate(page);
    setMobileMoreOpen(false);
  };

  return (
    <div
      data-gestao-ui="true"
      className="max-lg:h-screen max-lg:h-[100dvh] max-lg:overflow-hidden lg:min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col lg:flex-row"
    >
      {/* DESKTOP FIXED SIDEBAR */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 gestao-sidebar z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-100 shrink-0">
          <div className="w-8 h-8 rounded-lg icon-pedestal icon-pedestal-brand flex items-center justify-center shrink-0">
            <Box className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-[17px] tracking-tight text-slate-900 truncate">
            {brandName || "GEVGA 3D"}
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Menu principal">
          <SidebarButton
            active={activePage === "dashboard"}
            icon={LayoutDashboard}
            label="Dashboard"
            onClick={() => onNavigate("dashboard")}
          />

          {/* Expandable Financeiro Group */}
          <div>
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => setFinanceExpanded((prev) => !prev)}
              aria-expanded={financeExpanded}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                isFinancePage
                  ? "text-blue-700 bg-blue-50/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_3px_rgba(37,99,235,0.08)]"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                    isFinancePage
                      ? "icon-pedestal icon-pedestal-blue"
                      : "bg-slate-100/80 text-slate-400"
                  }`}
                >
                  <Wallet className="w-4 h-4" />
                </span>
                <span className="truncate">Financeiro</span>
              </span>
              {financeExpanded ? (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </Button>

            {financeExpanded && (
              <div className="mt-1 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
                {FINANCE_SUBPAGES.map((sub) => {
                  const SubIcon = sub.icon;
                  const active = activePage === sub.id;
                  return (
                    <Button
                      variant="migration"
                      size="migration"
                      key={sub.id}
                      type="button"
                      onClick={() => onNavigate(sub.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all text-left cursor-pointer ${
                        active
                          ? "bg-blue-50 text-blue-700 font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(37,99,235,0.1)]"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                      }`}
                    >
                      <SubIcon
                        className={`w-4 h-4 shrink-0 ${active ? "text-blue-600" : "text-slate-400"}`}
                      />
                      <span className="truncate">{sub.label}</span>
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          <SidebarButton
            active={activePage === "pedidos"}
            icon={ClipboardList}
            label="Pedidos"
            onClick={() => onNavigate("pedidos")}
          />
          <SidebarButton
            active={activePage === "calculadora"}
            icon={Calculator}
            label="Calculadora 3D"
            onClick={() => onNavigate("calculadora")}
          />
          <SidebarButton
            active={activePage === "materiais"}
            icon={Layers}
            label="Materiais"
            onClick={() => onNavigate("materiais")}
          />
          <SidebarButton
            active={activePage === "produtos"}
            icon={Package}
            label="Produtos"
            onClick={() => onNavigate("produtos")}
          />
          <SidebarButton
            active={activePage === "relatorios"}
            icon={BarChart3}
            label="Relatórios"
            onClick={() => onNavigate("relatorios")}
          />
          <SidebarButton
            active={activePage === "configuracoes"}
            icon={Settings}
            label="Configurações"
            onClick={() => onNavigate("configuracoes")}
          />
        </nav>

        <div className="px-3 py-3 border-t border-slate-100 space-y-2">
          {onGoToSite && (
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={onGoToSite}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">Ir para o site (/)</span>
            </Button>
          )}
          <p className="px-3 text-xs text-slate-400">Modo demonstração · Dados fictícios</p>
        </div>
      </aside>

      {/* MOBILE TOP APP BAR (Fixed 54px header) */}
      <header className="lg:hidden shrink-0 z-30 h-[54px] gestao-header border-b border-slate-200/80 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg icon-pedestal icon-pedestal-brand flex items-center justify-center shrink-0">
            <Box className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold text-slate-900 truncate leading-tight">
              {activePage === "dashboard" ? brandName || "GEVGA 3D" : meta.title}
            </h1>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-2">{mobilePrimaryAction}</div>
      </header>

      {/* MAIN CONTENT SHELL (Internally scrollable on mobile, document scroll on desktop) */}
      <div
        ref={mobileScrollRef}
        className="flex-1 min-h-0 max-lg:overflow-y-auto max-lg:overscroll-y-contain lg:overflow-visible lg:pl-64 flex flex-col min-w-0"
      >
        {/* DESKTOP TOP HEADER */}
        <header className="hidden lg:flex items-center justify-between gap-6 gestao-header border-b border-slate-200/80 px-8 py-5 shrink-0">
          <div className="min-w-0">
            <h1 className="text-[22px] font-semibold text-slate-900 tracking-tight leading-snug">
              {meta.title}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5 truncate">{meta.description}</p>
          </div>
          {headerActions && (
            <div className="flex items-center gap-2.5 shrink-0">{headerActions}</div>
          )}
        </header>

        {/* VIEWPORT BODY */}
        <main className="flex-1 px-3.5 py-3.5 pb-6 lg:px-8 lg:py-6 lg:pb-10 max-w-[1360px] w-full mx-auto">
          {/* Mobile Subtitle + Financeiro Sub-tabs */}
          <div className="lg:hidden mb-3">
            <p className="text-xs text-slate-500 leading-relaxed">{meta.description}</p>
            {isFinancePage && (
              <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {FINANCE_SUBPAGES.map((sub) => {
                  const active = activePage === sub.id;
                  return (
                    <Button
                      variant="migration"
                      size="migration"
                      key={sub.id}
                      type="button"
                      onClick={() => onNavigate(sub.id)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? "bg-blue-600 text-white"
                          : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {sub.shortLabel}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          {children}
        </main>
      </div>

      {/* MOBILE FIXED BOTTOM TAB BAR (60px + safe-area) */}
      <nav
        aria-label="Navegação rápida móvel"
        className="lg:hidden shrink-0 z-40 min-h-[60px] pb-[env(safe-area-inset-bottom)] gestao-bottom-nav border-t border-slate-200/90 grid grid-cols-5 items-center px-1"
      >
        <MobileTabButton
          active={activePage === "dashboard"}
          icon={LayoutDashboard}
          label="Início"
          onClick={() => handleMobileNav("dashboard")}
        />
        <MobileTabButton
          active={isFinancePage}
          icon={Wallet}
          label="Financeiro"
          onClick={() => handleMobileNav(isFinancePage ? activePage : "financeiro-visao-geral")}
        />
        <MobileTabButton
          active={activePage === "pedidos"}
          icon={ClipboardList}
          label="Pedidos"
          onClick={() => handleMobileNav("pedidos")}
        />
        <MobileTabButton
          active={activePage === "calculadora"}
          icon={Calculator}
          label="Calc 3D"
          onClick={() => handleMobileNav("calculadora")}
        />
        <MobileTabButton
          active={
            mobileMoreOpen ||
            activePage === "materiais" ||
            activePage === "produtos" ||
            activePage === "relatorios" ||
            activePage === "configuracoes"
          }
          icon={Menu}
          label="Mais"
          onClick={() => setMobileMoreOpen(true)}
        />
      </nav>

      {/* MOBILE "MAIS" APP MENU BOTTOM SHEET */}
      {mobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-end"
          onClick={() => setMobileMoreOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Menu completo"
        >
          <div
            className="w-full surface-modal rounded-t-3xl border-t border-slate-200 max-h-[85vh] overflow-y-auto pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1 bg-slate-300 rounded-full" />
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <div>
                <p className="text-base font-semibold text-slate-900">{brandName || "GEVGA 3D"}</p>
                <p className="text-xs text-slate-500">Todos os módulos do sistema</p>
              </div>
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Fechar menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="p-4 space-y-5">
              <div>
                <p className="px-2 mb-2 text-xs font-medium text-slate-400">Operação e catálogo</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <MobileMenuTile
                    icon={Layers}
                    label="Materiais"
                    active={activePage === "materiais"}
                    onClick={() => handleMobileNav("materiais")}
                  />
                  <MobileMenuTile
                    icon={Package}
                    label="Produtos"
                    active={activePage === "produtos"}
                    onClick={() => handleMobileNav("produtos")}
                  />
                  <MobileMenuTile
                    icon={BarChart3}
                    label="Relatórios"
                    active={activePage === "relatorios"}
                    onClick={() => handleMobileNav("relatorios")}
                  />
                  <MobileMenuTile
                    icon={Settings}
                    label="Configurações"
                    active={activePage === "configuracoes"}
                    onClick={() => handleMobileNav("configuracoes")}
                  />
                </div>
              </div>

              <div>
                <p className="px-2 mb-2 text-xs font-medium text-slate-400">Módulo financeiro</p>
                <div className="space-y-1.5">
                  {FINANCE_SUBPAGES.map((sub) => {
                    const SubIcon = sub.icon;
                    const active = activePage === sub.id;
                    return (
                      <Button
                        variant="migration"
                        size="migration"
                        key={sub.id}
                        type="button"
                        onClick={() => handleMobileNav(sub.id)}
                        className={`w-full min-h-[48px] px-4 rounded-xl flex items-center justify-between text-sm font-medium transition-colors ${
                          active
                            ? "bg-blue-50 text-blue-700"
                            : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <SubIcon
                            className={`w-4 h-4 ${active ? "text-blue-600" : "text-slate-500"}`}
                          />
                          {sub.label}
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </Button>
                    );
                  })}
                </div>
              </div>
              {onGoToSite && (
                <div className="pt-2 border-t border-slate-100">
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      onGoToSite();
                    }}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-between text-sm font-medium transition-colors"
                  >
                    <span className="flex items-center gap-3">
                      <Globe className="w-4 h-4 text-slate-500" />
                      Ir para o site (/)
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SidebarButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ElementType;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      variant="migration"
      size="migration"
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer ${
        active
          ? "bg-blue-50/90 text-blue-700 font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_6px_-1px_rgba(37,99,235,0.12)]"
          : "text-slate-600 hover:text-slate-900 hover:bg-slate-50/90"
      }`}
    >
      <span
        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
          active ? "icon-pedestal icon-pedestal-blue" : "bg-slate-100/80 text-slate-400"
        }`}
      >
        <Icon className="w-4 h-4" />
      </span>
      <span className="truncate">{label}</span>
    </Button>
  );
}

function MobileTabButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ElementType;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      variant="migration"
      size="migration"
      type="button"
      onClick={onClick}
      className={`h-[60px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 cursor-pointer ${
        active ? "text-blue-600" : "text-slate-500"
      }`}
    >
      <span
        className={`px-3 py-1 rounded-xl flex items-center justify-center transition-all ${
          active ? "icon-pedestal icon-pedestal-blue" : ""
        }`}
      >
        <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.25 : 1.85} />
      </span>
      <span
        className={`text-[10px] leading-none tracking-tight ${active ? "font-semibold" : "font-medium"}`}
      >
        {label}
      </span>
    </Button>
  );
}

function MobileMenuTile({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="migration"
      size="migration"
      type="button"
      onClick={onClick}
      className={`min-h-[56px] p-3.5 rounded-xl border text-left flex items-center gap-3 surface-card-interactive cursor-pointer ${
        active
          ? "surface-kpi-selected text-blue-700"
          : "surface-card border-slate-200 text-slate-700"
      }`}
    >
      <span
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 icon-pedestal ${
          active ? "icon-pedestal-blue" : "icon-pedestal-slate"
        }`}
      >
        <Icon className="w-4 h-4" />
      </span>
      <span className="text-sm font-medium truncate">{label}</span>
    </Button>
  );
}
