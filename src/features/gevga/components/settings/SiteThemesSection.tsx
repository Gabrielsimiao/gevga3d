import { Button } from "@/components/ui/button";
import React, { useEffect, useState } from "react";
import {
  CalendarClock,
  Check,
  Eye,
  Monitor,
  Palette,
  Plus,
  Smartphone,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ProductItem, SiteTheme, SiteThemeButtonShape, SiteThemeSchedule } from "../../types";
import { formatDateTimeBr, getThemeScheduleStatus } from "../../data/siteThemes";
import { Modal } from "../ui/Modal";
import { ThemeArtwork } from "../site/ThemeArtwork";
import { PublicStorefront } from "../site/PublicStorefront";

interface SiteThemesSectionProps {
  brandName: string;
  products: ProductItem[];
  themes: SiteTheme[];
  activeTheme: SiteTheme;
  activeSource: "manual" | "scheduled";
  manualThemeId: string;
  onActivateTheme: (themeId: string) => void;
  onSaveSchedule: (themeId: string, schedule?: SiteThemeSchedule) => void;
  onCreateCustomTheme: (theme: SiteTheme) => void;
  onDeleteCustomTheme: (themeId: string) => void;
}

function getDefaultScheduleRange(): { startAt: string; endAt: string } {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);

  const toLocalInput = (d: Date) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
  };

  return {
    startAt: toLocalInput(start),
    endAt: toLocalInput(end),
  };
}

export function SiteThemesSection({
  brandName,
  products,
  themes,
  activeTheme,
  activeSource,
  manualThemeId,
  onActivateTheme,
  onSaveSchedule,
  onCreateCustomTheme,
  onDeleteCustomTheme,
}: SiteThemesSectionProps) {
  // Preview Modal State
  const [previewThemeId, setPreviewThemeId] = useState<string | null>(null);
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">("desktop");

  // Schedule Modal State
  const [scheduleThemeId, setScheduleThemeId] = useState<string | null>(null);
  const [scheduleEnabled, setScheduleEnabled] = useState(true);
  const [scheduleStart, setScheduleStart] = useState("");
  const [scheduleEnd, setScheduleEnd] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [confirmClearSchedule, setConfirmClearSchedule] = useState(false);

  // Custom Theme Modal State
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customPromo, setCustomPromo] = useState("");
  const [customHeroTitle, setCustomHeroTitle] = useState("");
  const [customHeroSubtitle, setCustomHeroSubtitle] = useState("");
  const [customPrimary, setCustomPrimary] = useState("#2563EB");
  const [customAccent, setCustomAccent] = useState("#0F172A");
  const [customPageBg, setCustomPageBg] = useState("#F8FAFC");
  const [customButtonShape, setCustomButtonShape] = useState<SiteThemeButtonShape>("rounded-xl");
  const [customError, setCustomError] = useState("");

  // Delete Custom Theme Confirmation State
  const [deleteTargetTheme, setDeleteTargetTheme] = useState<SiteTheme | null>(null);

  const previewTheme = themes.find((t) => t.id === previewThemeId) || null;
  const scheduleTheme = themes.find((t) => t.id === scheduleThemeId) || null;

  useEffect(() => {
    if (!scheduleTheme) return;
    const defaults = getDefaultScheduleRange();
    setScheduleEnabled(scheduleTheme.schedule?.enabled ?? true);
    setScheduleStart(scheduleTheme.schedule?.startAt || defaults.startAt);
    setScheduleEnd(scheduleTheme.schedule?.endAt || defaults.endAt);
    setScheduleError("");
    setConfirmClearSchedule(false);
  }, [scheduleTheme]);

  const openCustomModal = () => {
    setCustomName("");
    setCustomDescription("");
    setCustomPromo("Campanha especial · Peças exclusivas impressas em 3D");
    setCustomHeroTitle("Edição especial do ateliê em impressão 3D");
    setCustomHeroSubtitle(
      "Seleção personalizada com cores temáticas para campanhas sazonais da vitrine.",
    );
    setCustomPrimary("#2563EB");
    setCustomAccent("#1D4ED8");
    setCustomPageBg("#F8FAFC");
    setCustomButtonShape("rounded-xl");
    setCustomError("");
    setCustomModalOpen(true);
  };

  const handleSaveScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTheme) return;

    if (scheduleEnabled) {
      if (!scheduleStart || !scheduleEnd) {
        setScheduleError("Informe a data e o horário de início e de encerramento.");
        return;
      }
      const startMs = new Date(scheduleStart).getTime();
      const endMs = new Date(scheduleEnd).getTime();
      if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
        setScheduleError("O encerramento deve ser posterior ao início do agendamento.");
        return;
      }
    }

    onSaveSchedule(scheduleTheme.id, {
      enabled: scheduleEnabled,
      startAt: scheduleStart,
      endAt: scheduleEnd,
    });
    setScheduleThemeId(null);
  };

  const handleCreateCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    if (!trimmedName) {
      setCustomError("Informe um nome para o tema personalizado.");
      return;
    }

    const isDarkBg = (() => {
      const hex = customPageBg.replace("#", "");
      if (hex.length !== 6) return false;
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return (r * 299 + g * 587 + b * 114) / 1000 < 140;
    })();

    const newTheme: SiteTheme = {
      id: `custom-${Date.now()}`,
      name: trimmedName,
      description:
        customDescription.trim() ||
        "Tema personalizado criado para campanhas exclusivas da vitrine pública.",
      isCustom: true,
      promoHighlight: customPromo.trim() || `${trimmedName} · Impressão 3D sob encomenda`,
      heroEyebrow: trimmedName,
      heroTitle: customHeroTitle.trim() || `Especial ${trimmedName} em Impressão 3D`,
      heroSubtitle:
        customHeroSubtitle.trim() ||
        "Peças funcionais, decoração e presentes exclusivos sem alterar preços do catálogo.",
      heroCtaLabel: "Explorar catálogo",
      highlightTitle: `Vitrine personalizada: ${trimmedName}`,
      highlightDescription:
        "Aparência exclusiva para o site público mantendo o painel administrativo intacto.",
      palette: {
        pageBg: customPageBg,
        surfaceBg: isDarkBg ? "#18181B" : "#FFFFFF",
        surfaceMutedBg: isDarkBg ? "#27272A" : "#F1F5F9",
        border: isDarkBg ? "#3F3F46" : "#E2E8F0",
        textPrimary: isDarkBg ? "#FAFAFA" : "#0F172A",
        textMuted: isDarkBg ? "#A1A1AA" : "#475569",
        primary: customPrimary,
        primaryText: "#FFFFFF",
        accent: customAccent,
        heroBg: isDarkBg ? "#141418" : "#FFFFFF",
        heroText: isDarkBg ? "#FAFAFA" : "#0F172A",
        heroMuted: isDarkBg ? "#A1A1AA" : "#475569",
        promoBg: customPrimary,
        promoText: "#FFFFFF",
        footerBg: isDarkBg ? "#09090B" : "#0F172A",
        footerText: "#CBD5E1",
        isDark: isDarkBg,
      },
      buttonShape: customButtonShape,
      sectionStyle: "clean",
      decorativeMotif: "custom",
    };

    onCreateCustomTheme(newTheme);
    setCustomModalOpen(false);
  };

  return (
    <>
      <section className="surface-card rounded-xl border p-5 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Temas do site</h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Personalize a aparência sazonal da vitrine pública sem alterar cores, menus ou telas
                do painel administrativo
              </p>
            </div>
          </div>

          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={openCustomModal}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-blue-600" />
            <span>Novo tema personalizado</span>
          </Button>
        </div>

        {/* Active Storefront Summary */}
        <div className="surface-recessed rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-lg border border-slate-200 shadow-xs shrink-0 flex items-center justify-center"
              style={{
                backgroundColor: activeTheme.palette.heroBg,
                color: activeTheme.palette.primary,
              }}
            >
              <Palette className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Tema publicado atualmente na vitrine pública</p>
              <p className="text-sm font-semibold text-slate-900 truncate">
                {activeTheme.name}{" "}
                <span className="text-xs font-normal text-slate-500">
                  {activeSource === "scheduled" && activeTheme.schedule
                    ? `· Ativo por agendamento até ${formatDateTimeBr(activeTheme.schedule.endAt)}`
                    : activeTheme.isDefault
                      ? "· Aparência padrão do site"
                      : "· Ativado manualmente"}
                </span>
              </p>
            </div>
          </div>

          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => {
              setPreviewThemeId(activeTheme.id);
              setPreviewViewport("desktop");
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-blue-600" />
            <span>Visualizar vitrine atual</span>
          </Button>
        </div>

        {/* Themes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {themes.map((theme) => {
            const isEffectiveActive = activeTheme.id === theme.id;
            const isManualActive = manualThemeId === theme.id && activeSource === "manual";
            const scheduleStatus = getThemeScheduleStatus(theme);

            return (
              <article
                key={theme.id}
                className={`rounded-xl border flex flex-col justify-between overflow-hidden ${
                  isEffectiveActive
                    ? "surface-kpi surface-kpi-selected"
                    : "surface-card surface-card-interactive"
                }`}
              >
                <div>
                  {/* Preview Image / Artwork */}
                  <div className="relative aspect-[16/9] border-b border-slate-200/70 overflow-hidden">
                    <ThemeArtwork theme={theme} className="w-full h-full" compact />
                    {/* Subtle color palette swatch dots */}
                    <div
                      className="absolute bottom-2.5 right-2.5 flex items-center gap-1 px-2 py-1 rounded-lg bg-white/90 border border-slate-200/80 shadow-xs"
                      aria-hidden="true"
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-slate-300/60"
                        style={{ backgroundColor: theme.palette.pageBg }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-slate-300/60"
                        style={{ backgroundColor: theme.palette.primary }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-slate-300/60"
                        style={{ backgroundColor: theme.palette.accent }}
                      />
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                        {theme.name}
                      </h3>
                      {isEffectiveActive && (
                        <span className="text-xs font-semibold text-blue-700 inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                          <Check className="w-3.5 h-3.5" />
                          <span>Ativo</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                      {theme.description}
                    </p>

                    {/* Schedule readout */}
                    {scheduleStatus !== "none" && theme.schedule && (
                      <div className="pt-1 text-[11px] text-slate-600 tabular-nums leading-snug">
                        {scheduleStatus === "active" && (
                          <span className="text-emerald-700 font-medium">
                            Agendado ativo até {formatDateTimeBr(theme.schedule.endAt)}
                          </span>
                        )}
                        {scheduleStatus === "scheduled" && (
                          <span className="text-blue-700 font-medium">
                            Agendado: {formatDateTimeBr(theme.schedule.startAt)} —{" "}
                            {formatDateTimeBr(theme.schedule.endAt)}
                          </span>
                        )}
                        {scheduleStatus === "ended" && (
                          <span className="text-slate-400">
                            Último período encerrado · retornou ao Tema padrão
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center gap-2">
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={() => {
                      setPreviewThemeId(theme.id);
                      setPreviewViewport("desktop");
                    }}
                    className="min-h-[40px] flex-1 px-3 py-2 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Visualizar</span>
                  </Button>

                  {!theme.isDefault && (
                    <Button
                      variant="migration"
                      size="migration"
                      type="button"
                      onClick={() => setScheduleThemeId(theme.id)}
                      title="Agendar início e término"
                      aria-label={`Agendar tema ${theme.name}`}
                      className={`min-h-[40px] min-w-[40px] px-2.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center justify-center transition-colors cursor-pointer ${
                        scheduleStatus === "scheduled" || scheduleStatus === "active"
                          ? "border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100/70"
                          : "border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      <CalendarClock className="w-4 h-4" />
                    </Button>
                  )}

                  {theme.isCustom && (
                    <Button
                      variant="migration"
                      size="migration"
                      type="button"
                      onClick={() => setDeleteTargetTheme(theme)}
                      title="Excluir tema personalizado"
                      aria-label={`Excluir tema ${theme.name}`}
                      className="min-h-[40px] min-w-[40px] px-2.5 py-2 rounded-lg border border-slate-200 hover:border-rose-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}

                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={() => onActivateTheme(theme.id)}
                    disabled={isManualActive}
                    className={`min-h-[40px] flex-1 px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      isManualActive
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80 cursor-default"
                        : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                    }`}
                  >
                    {isManualActive ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Ativo</span>
                      </>
                    ) : (
                      <span>Ativar</span>
                    )}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 1. Preview Modal (Computador / Celular) */}
      <Modal
        open={Boolean(previewTheme)}
        onClose={() => setPreviewThemeId(null)}
        title={previewTheme ? `Pré-visualização — ${previewTheme.name}` : "Pré-visualização"}
        subtitle="Simulação exclusiva da vitrine pública. Nenhuma alteração é publicada até você clicar em Ativar tema."
        maxWidthClass="sm:max-w-5xl"
        footer={
          previewTheme && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Preços, estoque e configurações do painel administrativo não são modificados pelo
                tema.
              </p>
              <div className="flex items-center justify-end gap-2.5">
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={() => setPreviewThemeId(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 transition-colors cursor-pointer"
                >
                  Fechar
                </Button>
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={() => {
                    onActivateTheme(previewTheme.id);
                    setPreviewThemeId(null);
                  }}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Ativar tema</span>
                </Button>
              </div>
            </div>
          )
        }
      >
        {previewTheme && (
          <div className="space-y-4">
            {/* Viewport Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Modo de visualização"
                className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80 self-start"
              >
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  role="tab"
                  aria-selected={previewViewport === "desktop"}
                  onClick={() => setPreviewViewport("desktop")}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    previewViewport === "desktop"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Computador</span>
                </Button>
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  role="tab"
                  aria-selected={previewViewport === "mobile"}
                  onClick={() => setPreviewViewport("mobile")}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    previewViewport === "mobile"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Celular</span>
                </Button>
              </div>

              <span className="text-xs text-slate-500">
                {previewViewport === "desktop"
                  ? "Visualização em tela larga (desktop)"
                  : "Visualização mobile (375 px)"}
              </span>
            </div>

            {/* Storefront Stage */}
            <div className="rounded-xl border border-slate-200 bg-slate-100/70 p-3 sm:p-5 overflow-hidden">
              {previewViewport === "desktop" ? (
                <div className="rounded-xl border border-slate-300/80 overflow-hidden shadow-md bg-white max-h-[58vh] overflow-y-auto">
                  <PublicStorefront
                    brandName={brandName}
                    theme={previewTheme}
                    products={products}
                    viewportMode="desktop"
                    isPreview
                  />
                </div>
              ) : (
                <div className="w-full max-w-[375px] mx-auto rounded-[28px] border-[6px] border-slate-800 bg-slate-800 shadow-xl overflow-hidden">
                  <div className="h-5 bg-slate-800 flex items-center justify-center">
                    <div className="w-16 h-1.5 rounded-full bg-slate-600" />
                  </div>
                  <div className="max-h-[56vh] overflow-y-auto bg-white rounded-b-[20px]">
                    <PublicStorefront
                      brandName={brandName}
                      theme={previewTheme}
                      products={products}
                      viewportMode="mobile"
                      isPreview
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* 2. Schedule Modal */}
      <Modal
        open={Boolean(scheduleTheme)}
        onClose={() => setScheduleThemeId(null)}
        title={scheduleTheme ? `Agendar tema — ${scheduleTheme.name}` : "Agendar tema"}
        subtitle="Defina início e término para ativar e retornar automaticamente ao Tema padrão."
        maxWidthClass="sm:max-w-md"
      >
        {scheduleTheme && (
          <form onSubmit={handleSaveScheduleSubmit} className="space-y-4">
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
              <input
                type="checkbox"
                checked={scheduleEnabled}
                onChange={(e) => {
                  setScheduleEnabled(e.target.checked);
                  setScheduleError("");
                }}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <div>
                <span className="block text-sm font-medium text-slate-900">
                  Ativar agendamento automático
                </span>
                <span className="block text-xs text-slate-500 mt-0.5 leading-snug">
                  O site exibirá este tema no intervalo programado e retornará ao Tema padrão ao
                  encerrar.
                </span>
              </div>
            </label>

            <div className="grid grid-cols-1 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Data e horário de início
                </label>
                <input
                  type="datetime-local"
                  value={scheduleStart}
                  onChange={(e) => {
                    setScheduleStart(e.target.value);
                    setScheduleError("");
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Data e horário de encerramento
                </label>
                <input
                  type="datetime-local"
                  value={scheduleEnd}
                  onChange={(e) => {
                    setScheduleEnd(e.target.value);
                    setScheduleError("");
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            {scheduleError && <p className="text-xs font-medium text-rose-600">{scheduleError}</p>}

            {scheduleTheme.schedule && confirmClearSchedule && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 space-y-2">
                <p className="text-xs font-medium text-rose-700">
                  Confirmar remoção do agendamento de "{scheduleTheme.name}"?
                </p>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={() => setConfirmClearSchedule(false)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    Cancelar
                  </Button>
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={() => {
                      onSaveSchedule(scheduleTheme.id, undefined);
                      setScheduleThemeId(null);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer"
                  >
                    Confirmar remoção
                  </Button>
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
              {scheduleTheme.schedule && !confirmClearSchedule ? (
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={() => setConfirmClearSchedule(true)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-xs font-medium text-rose-600 transition-colors cursor-pointer"
                >
                  Remover agendamento
                </Button>
              ) : (
                <span />
              )}

              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={() => setScheduleThemeId(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancelar
                </Button>
                <Button
                  variant="migration"
                  size="migration"
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  Salvar agendamento
                </Button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* 3. Custom Theme Modal */}
      <Modal
        open={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        title="Novo tema personalizado"
        subtitle="Crie uma variação visual exclusiva para datas comemorativas ou campanhas da vitrine."
        maxWidthClass="sm:max-w-lg"
      >
        <form onSubmit={handleCreateCustomSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nome do tema
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => {
                  setCustomName(e.target.value);
                  setCustomError("");
                }}
                placeholder="Ex: Aniversário do Ateliê, Dia do Consumidor..."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Breve descrição
              </label>
              <input
                type="text"
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                placeholder="Ex: Visual comemorativo com destaque para peças autorais"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Faixa promocional no topo da vitrine
              </label>
              <input
                type="text"
                value={customPromo}
                onChange={(e) => setCustomPromo(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Título do banner principal
              </label>
              <input
                type="text"
                value={customHeroTitle}
                onChange={(e) => setCustomHeroTitle(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Cor principal
                </label>
                <div className="flex items-center gap-2 min-h-[44px] px-3 rounded-xl border border-slate-200">
                  <input
                    type="color"
                    value={customPrimary}
                    onChange={(e) => setCustomPrimary(e.target.value)}
                    className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
                  />
                  <span className="text-xs font-mono text-slate-600">
                    {customPrimary.toUpperCase()}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Cor de destaque
                </label>
                <div className="flex items-center gap-2 min-h-[44px] px-3 rounded-xl border border-slate-200">
                  <input
                    type="color"
                    value={customAccent}
                    onChange={(e) => setCustomAccent(e.target.value)}
                    className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
                  />
                  <span className="text-xs font-mono text-slate-600">
                    {customAccent.toUpperCase()}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Fundo da página
                </label>
                <div className="flex items-center gap-2 min-h-[44px] px-3 rounded-xl border border-slate-200">
                  <input
                    type="color"
                    value={customPageBg}
                    onChange={(e) => setCustomPageBg(e.target.value)}
                    className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
                  />
                  <span className="text-xs font-mono text-slate-600">
                    {customPageBg.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Estilo dos botões na vitrine
              </label>
              <select
                value={customButtonShape}
                onChange={(e) => setCustomButtonShape(e.target.value as SiteThemeButtonShape)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="rounded-xl">Arredondado moderno</option>
                <option value="rounded-full">Bordas suaves (cápsula)</option>
                <option value="rounded-md">Geométrico reto</option>
              </select>
            </div>
          </div>

          {customError && <p className="text-xs font-medium text-rose-600">{customError}</p>}

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => setCustomModalOpen(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              variant="migration"
              size="migration"
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              Criar tema
            </Button>
          </div>
        </form>
      </Modal>

      {/* 4. Delete Custom Theme Confirmation Modal */}
      <Modal
        open={Boolean(deleteTargetTheme)}
        onClose={() => setDeleteTargetTheme(null)}
        title="Excluir tema personalizado"
        subtitle="Esta ação remove o tema personalizado da lista da vitrine."
        maxWidthClass="sm:max-w-md"
      >
        {deleteTargetTheme && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">
              Tem certeza que deseja excluir o tema{" "}
              <span className="font-semibold text-slate-900">"{deleteTargetTheme.name}"</span>? Caso
              esteja ativo no site, a vitrine retornará para o Tema padrão.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setDeleteTargetTheme(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => {
                  onDeleteCustomTheme(deleteTargetTheme.id);
                  setDeleteTargetTheme(null);
                }}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Confirmar exclusão
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
