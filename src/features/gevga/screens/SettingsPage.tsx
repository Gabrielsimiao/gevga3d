import { Button } from "@/components/ui/button";
import React, { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  LayoutDashboard,
  Monitor,
  Moon,
  Package,
  Sliders,
  Sun,
  Wallet,
} from "lucide-react";
import {
  BusinessSettings,
  IconStyle,
  ProductItem,
  SiteTheme,
  SiteThemeSchedule,
  ThemeMode,
} from "../types";
import { getSystemPrefersDark } from "../utils/appearance";
import { SiteThemesSection } from "../components/settings/SiteThemesSection";

interface SettingsPageProps {
  settings: BusinessSettings;
  onUpdateSettings: (next: BusinessSettings) => void;
  onSaveCelebrate?: () => void;
  products: ProductItem[];
  siteThemes: SiteTheme[];
  activeSiteTheme: SiteTheme;
  activeSiteThemeSource: "manual" | "scheduled";
  manualSiteThemeId: string;
  onActivateSiteTheme: (themeId: string) => void;
  onSaveSiteThemeSchedule: (themeId: string, schedule?: SiteThemeSchedule) => void;
  onCreateCustomSiteTheme: (theme: SiteTheme) => void;
  onDeleteCustomSiteTheme: (themeId: string) => void;
}

const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  description: string;
  icon: React.ElementType;
}[] = [
  {
    id: "light",
    label: "Claro",
    description: "Fundo claro e contraste suave",
    icon: Sun,
  },
  {
    id: "dark",
    label: "Escuro",
    description: "Interface escura confortável",
    icon: Moon,
  },
  {
    id: "auto",
    label: "Automático",
    description: "Seguir o tema do dispositivo",
    icon: Monitor,
  },
];

const ICON_STYLE_OPTIONS: {
  id: IconStyle;
  label: string;
  badge: string;
  description: string;
}[] = [
  {
    id: "outline",
    label: "Contornados",
    badge: "Outline",
    description: "Ícones com traços simples e modernos.",
  },
  {
    id: "filled",
    label: "Preenchidos",
    badge: "Filled",
    description: "Ícones com preenchimento.",
  },
  {
    id: "duotone",
    label: "Duotone",
    badge: "Duotone",
    description: "Ícones com duas tonalidades.",
  },
];

export function SettingsPage({
  settings,
  onUpdateSettings,
  onSaveCelebrate,
  products,
  siteThemes,
  activeSiteTheme,
  activeSiteThemeSource,
  manualSiteThemeId,
  onActivateSiteTheme,
  onSaveSiteThemeSchedule,
  onCreateCustomSiteTheme,
  onDeleteCustomSiteTheme,
}: SettingsPageProps) {
  const [form, setForm] = useState<BusinessSettings>(settings);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(form);
    onSaveCelebrate?.();
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 3000);
  };

  const handleSelectTheme = (theme: ThemeMode) => {
    const next = { ...form, theme };
    setForm(next);
    onUpdateSettings(next);
  };

  const handleSelectIconStyle = (iconStyle: IconStyle) => {
    const next = { ...form, iconStyle };
    setForm(next);
    onUpdateSettings(next);
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-5xl">
      <form onSubmit={handleSave} className="space-y-4 sm:space-y-6">
        {/* 1. Aparência */}
        <section className="surface-card rounded-xl border p-3.5 sm:p-6 space-y-4 sm:space-y-6">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
              <Sun className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Aparência</h2>
              <p className="text-xs text-slate-500">
                Personalize o tema e o estilo visual dos ícones em todo o sistema
              </p>
            </div>
          </div>

          {/* Tema do sistema */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-800">Tema do sistema</label>
              {form.theme === "auto" && (
                <span className="text-xs text-slate-500">
                  Dispositivo atual: {systemDark ? "Escuro" : "Claro"}
                </span>
              )}
            </div>

            <div
              role="radiogroup"
              aria-label="Tema do sistema"
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = form.theme === opt.id;
                return (
                  <Button
                    variant="migration"
                    size="migration"
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectTheme(opt.id)}
                    className={`min-h-[76px] p-3.5 rounded-xl border text-left flex items-start gap-3 cursor-pointer ${
                      selected
                        ? "surface-kpi surface-kpi-selected"
                        : "surface-card surface-card-interactive"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 icon-pedestal ${
                        selected ? "icon-pedestal-brand" : "icon-pedestal-slate"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            selected ? "text-blue-700" : "text-slate-900"
                          }`}
                        >
                          {opt.label}
                        </span>
                        {selected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                        {opt.description}
                      </p>
                    </div>
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Estilo dos ícones */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-800">
                Estilo dos ícones
              </label>
              <p className="text-xs text-slate-500 mt-0.5">
                Aplicado no menu lateral, Dashboard, botões, cards e demais telas
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Estilo dos ícones"
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              {ICON_STYLE_OPTIONS.map((opt) => {
                const selected = form.iconStyle === opt.id;
                return (
                  <Button
                    variant="migration"
                    size="migration"
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectIconStyle(opt.id)}
                    className={`p-3.5 rounded-xl border text-left flex flex-col justify-between gap-3 cursor-pointer ${
                      selected
                        ? "surface-kpi surface-kpi-selected"
                        : "surface-card surface-card-interactive"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            selected ? "text-blue-700" : "text-slate-900"
                          }`}
                        >
                          {opt.label}{" "}
                          <span className="text-xs font-normal text-slate-500">({opt.badge})</span>
                        </span>
                        {selected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-500 leading-snug">{opt.description}</p>
                    </div>

                    {/* Visual preview isolated to this style */}
                    <div
                      data-preview-icon-style={opt.id}
                      aria-hidden="true"
                      className="rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2.5 flex items-center justify-between gap-2"
                    >
                      <span className="w-8 h-8 rounded-lg bg-white border border-slate-200/70 text-blue-600 flex items-center justify-center">
                        <LayoutDashboard className="w-4 h-4" />
                      </span>
                      <span className="w-8 h-8 rounded-lg bg-white border border-slate-200/70 text-slate-700 flex items-center justify-center">
                        <Wallet className="w-4 h-4" />
                      </span>
                      <span className="w-8 h-8 rounded-lg bg-white border border-slate-200/70 text-slate-700 flex items-center justify-center">
                        <Package className="w-4 h-4" />
                      </span>
                      <span className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                    </div>
                  </Button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Preferências do sistema */}
        <section className="surface-card rounded-xl border p-3.5 sm:p-6 space-y-3.5 sm:space-y-4">
          <div className="flex items-center gap-2.5 pb-2.5 sm:pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Preferências do sistema</h2>
              <p className="text-xs text-slate-500">
                Unidades padrão de medida, moeda e alertas visuais
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Moeda padrão
              </label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value as "BRL" | "USD" })}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="BRL">Real Brasileiro (R$)</option>
                <option value="USD">Dólar Americano ($)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Formato de data
              </label>
              <select
                value={form.dateFormat}
                onChange={(e) =>
                  setForm({ ...form, dateFormat: e.target.value as "DD/MM/YYYY" | "YYYY-MM-DD" })
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="DD/MM/YYYY">DD/MM/AAAA</option>
                <option value="YYYY-MM-DD">AAAA-MM-DD</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Unidade de peso
              </label>
              <select
                value={form.defaultWeightUnit}
                onChange={(e) =>
                  setForm({ ...form, defaultWeightUnit: e.target.value as "g" | "kg" })
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="g">Gramas (g)</option>
                <option value="kg">Quilogramas (kg)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Alerta estoque baixo (g)
              </label>
              <input
                type="number"
                min="0"
                value={form.lowStockAlertGrams}
                onChange={(e) =>
                  setForm({ ...form, lowStockAlertGrams: Number(e.target.value) || 0 })
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </section>

        {/* Save Action */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          {savedFeedback ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="w-4 h-4" />
              Configurações atualizadas para esta sessão de demonstração.
            </span>
          ) : (
            <span className="text-xs text-slate-400">
              As alterações visuais aplicam-se imediatamente na navegação.
            </span>
          )}
          <Button
            variant="migration"
            size="migration"
            type="submit"
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Salvar preferências
          </Button>
        </div>
      </form>

      {/* 3. Temas do site (exclusivo para a vitrine pública) */}
      <SiteThemesSection
        brandName={settings.displayBrandName}
        products={products}
        themes={siteThemes}
        activeTheme={activeSiteTheme}
        activeSource={activeSiteThemeSource}
        manualThemeId={manualSiteThemeId}
        onActivateTheme={onActivateSiteTheme}
        onSaveSchedule={onSaveSiteThemeSchedule}
        onCreateCustomTheme={onCreateCustomSiteTheme}
        onDeleteCustomTheme={onDeleteCustomSiteTheme}
      />
    </div>
  );
}
