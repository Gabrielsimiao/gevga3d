import { Button } from "@/components/ui/button";
import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Coins,
  Cpu,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { formatCurrency } from "../utils/format";
import {
  calculateFdmPricing,
  CalculatorFilamentType,
  CalculatorFormState,
  CalculatorMaterialRow,
  createEmptyMaterialRow,
  createInitialCalculatorState,
  formatDurationHours,
  ProjectInputMode,
} from "../utils/calculator3d";

interface CalculatorPageProps {
  onSaveCelebrate?: () => void;
}

const FILAMENT_TYPES: CalculatorFilamentType[] = [
  "PLA",
  "PLA+",
  "PETG",
  "ABS",
  "ASA",
  "TPU",
  "Outros",
];

function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return "0,0%";
  return `${value.toFixed(1).replace(".", ",")}%`;
}

export function CalculatorPage(_props: CalculatorPageProps) {
  const [form, setForm] = useState<CalculatorFormState>(() => createInitialCalculatorState());
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const result = useMemo(() => calculateFdmPricing(form), [form]);

  // Helper to sync first material row when syncedWithProject is enabled
  const syncMaterialsWithProject = (nextForm: CalculatorFormState): CalculatorFormState => {
    const firstMaterial = nextForm.materials[0];
    if (nextForm.materials.length !== 1 || !firstMaterial?.syncedWithProject) {
      return nextForm;
    }
    const qty = Math.max(1, Math.floor(Number(nextForm.quantity.replace(",", ".")) || 1));
    const totalGrams =
      nextForm.inputMode === "per-piece"
        ? (Number(nextForm.weightPerPieceGrams.replace(",", ".")) || 0) * qty
        : Number(nextForm.totalBatchWeightGrams.replace(",", ".")) || 0;

    const syncedValue = totalGrams > 0 ? String(Number(totalGrams.toFixed(2))) : "";

    return {
      ...nextForm,
      materials: [
        {
          ...firstMaterial,
          consumptionGrams: syncedValue,
        },
      ],
    };
  };

  const updateProjectField = <K extends keyof CalculatorFormState>(
    key: K,
    value: CalculatorFormState[K],
  ) => {
    setForm((prev) => syncMaterialsWithProject({ ...prev, [key]: value }));
  };

  const handleInputModeChange = (mode: ProjectInputMode) => {
    setForm((prev) => {
      if (prev.inputMode === mode) return prev;
      const qty = Math.max(1, Math.floor(Number(prev.quantity.replace(",", ".")) || 1));

      if (mode === "batch-total") {
        const wPerPiece = Number(prev.weightPerPieceGrams.replace(",", ".")) || 0;
        const hPerPiece = Number(prev.printHoursPerPiece.replace(",", ".")) || 0;
        const mPerPiece = Number(prev.printMinutesPerPiece.replace(",", ".")) || 0;
        const totalMins = Math.round((hPerPiece * 60 + mPerPiece) * qty);
        return syncMaterialsWithProject({
          ...prev,
          inputMode: mode,
          totalBatchWeightGrams:
            wPerPiece > 0
              ? String(Number((wPerPiece * qty).toFixed(2)))
              : prev.totalBatchWeightGrams,
          totalBatchHours:
            totalMins > 0 ? String(Math.floor(totalMins / 60)) : prev.totalBatchHours,
          totalBatchMinutes: totalMins > 0 ? String(totalMins % 60) : prev.totalBatchMinutes,
        });
      } else {
        const totalW = Number(prev.totalBatchWeightGrams.replace(",", ".")) || 0;
        const totalH = Number(prev.totalBatchHours.replace(",", ".")) || 0;
        const totalM = Number(prev.totalBatchMinutes.replace(",", ".")) || 0;
        const perPieceMins = Math.round((totalH * 60 + totalM) / qty);
        return syncMaterialsWithProject({
          ...prev,
          inputMode: mode,
          weightPerPieceGrams:
            totalW > 0 ? String(Number((totalW / qty).toFixed(2))) : prev.weightPerPieceGrams,
          printHoursPerPiece:
            perPieceMins > 0 ? String(Math.floor(perPieceMins / 60)) : prev.printHoursPerPiece,
          printMinutesPerPiece:
            perPieceMins > 0 ? String(perPieceMins % 60) : prev.printMinutesPerPiece,
        });
      }
    });
  };

  const handleUpdateMaterial = (id: string, patch: Partial<CalculatorMaterialRow>) => {
    setForm((prev) => ({
      ...prev,
      materials: prev.materials.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const handleAddMaterial = () => {
    setForm((prev) => ({
      ...prev,
      materials: [
        ...prev.materials.map((m) => ({ ...m, syncedWithProject: false })),
        createEmptyMaterialRow(false),
      ],
    }));
  };

  const handleRemoveMaterial = (id: string) => {
    setForm((prev) => {
      if (prev.materials.length <= 1) return prev;
      return {
        ...prev,
        materials: prev.materials.filter((m) => m.id !== id),
      };
    });
  };

  const handleReset = () => {
    setForm(createInitialCalculatorState());
    setAdvancedOpen(false);
  };

  const inputClass =
    "w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600";
  const monoInputClass =
    "w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600";

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="surface-card rounded-xl border px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-600 min-w-0">
          <div className="w-8 h-8 rounded-lg icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
            <Calculator className="w-4 h-4" />
          </div>
          <p className="leading-relaxed">
            Cálculo temporário em tempo real para impressão 3D FDM. Os dados ficam apenas nesta tela
            enquanto você calcula.
          </p>
        </div>

        <Button
          variant="migration"
          size="migration"
          type="button"
          onClick={handleReset}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-end sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Limpar</span>
        </Button>
      </div>

      {/* Mobile Floating Real-Time Strip */}
      <div className="xl:hidden sticky top-1.5 z-20 rounded-xl bg-white/95 backdrop-blur-md border border-blue-200/80 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_20px_-6px_rgba(37,99,235,0.18)]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">Preço sugerido / peça</p>
            <p className="text-lg font-mono tabular-nums font-bold text-blue-700 truncate">
              {result.isValid ? formatCurrency(result.suggestedPricePerPiece) : "—"}
            </p>
          </div>
          <div className="text-right min-w-0">
            <p className="text-[11px] font-medium text-slate-500">
              Total ({result.quantity} {result.quantity === 1 ? "peça" : "peças"})
            </p>
            <p className="text-sm font-mono tabular-nums font-semibold text-slate-900">
              {result.isValid ? formatCurrency(result.suggestedPriceTotal) : "—"}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[11px] font-medium text-slate-500">Lucro</p>
            <p className="text-sm font-mono tabular-nums font-semibold text-emerald-700">
              {result.isValid ? formatCurrency(result.estimatedProfitTotal) : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Main Responsive 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: 4 Calculator Sections */}
        <div className="xl:col-span-7 space-y-5 order-1">
          {/* SEÇÃO 1 — INFORMAÇÕES DO PROJETO */}
          <section className="surface-card rounded-xl border p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    1. Informações do projeto
                  </h2>
                  <p className="text-xs text-slate-500">
                    Defina identificação, quantidade, peso e tempo de impressão
                  </p>
                </div>
              </div>

              {/* Input mode toggle: per-piece vs batch-total */}
              <div
                role="tablist"
                aria-label="Modo de entrada de peso e tempo"
                className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70 self-start sm:self-auto"
              >
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  role="tab"
                  aria-selected={form.inputMode === "per-piece"}
                  onClick={() => handleInputModeChange("per-piece")}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    form.inputMode === "per-piece"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Por peça
                </Button>
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  role="tab"
                  aria-selected={form.inputMode === "batch-total"}
                  onClick={() => handleInputModeChange("batch-total")}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    form.inputMode === "batch-total"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Total do lote
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nome da peça ou projeto
                </label>
                <input
                  type="text"
                  value={form.projectName}
                  onChange={(e) => updateProjectField("projectName", e.target.value)}
                  placeholder="Ex.: Suporte articulado ou organizador"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Quantidade de peças
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.quantity}
                  onChange={(e) => updateProjectField("quantity", e.target.value)}
                  placeholder="1"
                  className={monoInputClass}
                />
              </div>
            </div>

            {form.inputMode === "per-piece" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Peso utilizado por peça (g)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={form.weightPerPieceGrams}
                      onChange={(e) => updateProjectField("weightPerPieceGrams", e.target.value)}
                      placeholder="Ex.: 120"
                      className={`${monoInputClass} pr-9`}
                    />
                    <span className="text-xs text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2">
                      g
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tempo de impressão por peça
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.printHoursPerPiece}
                        onChange={(e) => updateProjectField("printHoursPerPiece", e.target.value)}
                        placeholder="0"
                        className={`${monoInputClass} pr-8`}
                      />
                      <span className="text-xs text-slate-400 absolute right-3 top-1/2 -translate-y-1/2">
                        h
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="59"
                        step="1"
                        value={form.printMinutesPerPiece}
                        onChange={(e) => updateProjectField("printMinutesPerPiece", e.target.value)}
                        placeholder="0"
                        className={`${monoInputClass} pr-10`}
                      />
                      <span className="text-xs text-slate-400 absolute right-3 top-1/2 -translate-y-1/2">
                        min
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Consumo total de material do lote (g)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={form.totalBatchWeightGrams}
                      onChange={(e) => updateProjectField("totalBatchWeightGrams", e.target.value)}
                      placeholder="Ex.: 480"
                      className={`${monoInputClass} pr-9`}
                    />
                    <span className="text-xs text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2">
                      g
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tempo total de impressão do lote
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.totalBatchHours}
                        onChange={(e) => updateProjectField("totalBatchHours", e.target.value)}
                        placeholder="0"
                        className={`${monoInputClass} pr-8`}
                      />
                      <span className="text-xs text-slate-400 absolute right-3 top-1/2 -translate-y-1/2">
                        h
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="59"
                        step="1"
                        value={form.totalBatchMinutes}
                        onChange={(e) => updateProjectField("totalBatchMinutes", e.target.value)}
                        placeholder="0"
                        className={`${monoInputClass} pr-10`}
                      />
                      <span className="text-xs text-slate-400 absolute right-3 top-1/2 -translate-y-1/2">
                        min
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Calculated Totals Readout */}
            <div className="surface-recessed rounded-xl px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between sm:justify-start gap-2">
                <span className="text-slate-500">
                  {form.inputMode === "per-piece"
                    ? "Consumo total do lote:"
                    : "Peso médio por peça:"}
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  {form.inputMode === "per-piece"
                    ? `${result.totalWeightGrams.toFixed(1).replace(".0", "")} g`
                    : `${result.weightPerPieceGrams.toFixed(1).replace(".0", "")} g`}
                </span>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-2">
                <span className="text-slate-500">
                  {form.inputMode === "per-piece"
                    ? "Tempo total do lote:"
                    : "Tempo médio por peça:"}
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  {form.inputMode === "per-piece"
                    ? formatDurationHours(result.totalPrintHours)
                    : formatDurationHours(result.printHoursPerPiece)}
                </span>
              </div>
            </div>
          </section>

          {/* SEÇÃO 2 — MATERIAIS E FILAMENTOS */}
          <section className="surface-card rounded-xl border p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    2. Materiais e filamentos
                  </h2>
                  <p className="text-xs text-slate-500">
                    Informe o preço e o peso do rolo para calcular o custo por grama
                  </p>
                </div>
              </div>

              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={handleAddMaterial}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 text-xs font-medium text-blue-700 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar material</span>
              </Button>
            </div>

            <div className="space-y-4">
              {form.materials.map((mat, index) => {
                const detail = result.materialsDetail[index];
                return (
                  <div key={mat.id} className="surface-recessed rounded-xl p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800">
                        {form.materials.length > 1
                          ? `Material ${index + 1}`
                          : "Filamento utilizado"}
                      </span>

                      <div className="flex items-center gap-2">
                        {!mat.syncedWithProject &&
                          form.materials.length === 1 &&
                          result.totalWeightGrams > 0 && (
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() =>
                                handleUpdateMaterial(mat.id, {
                                  syncedWithProject: true,
                                  consumptionGrams: String(
                                    Number(result.totalWeightGrams.toFixed(2)),
                                  ),
                                })
                              }
                              className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                            >
                              Usar peso do projeto ({result.totalWeightGrams.toFixed(0)} g)
                            </Button>
                          )}

                        {form.materials.length > 1 && (
                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={() => handleRemoveMaterial(mat.id)}
                            aria-label={`Remover material ${index + 1}`}
                            className="min-h-[34px] min-w-[34px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Nome do material
                        </label>
                        <input
                          type="text"
                          value={mat.name}
                          onChange={(e) => handleUpdateMaterial(mat.id, { name: e.target.value })}
                          placeholder="Ex.: PLA Matte Preto"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Tipo de filamento
                        </label>
                        <select
                          value={mat.filamentType}
                          onChange={(e) =>
                            handleUpdateMaterial(mat.id, {
                              filamentType: e.target.value as CalculatorFilamentType,
                            })
                          }
                          className={inputClass}
                        >
                          {FILAMENT_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Consumo total (g)
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            step="0.1"
                            value={mat.consumptionGrams}
                            onChange={(e) =>
                              handleUpdateMaterial(mat.id, {
                                consumptionGrams: e.target.value,
                                syncedWithProject: false,
                              })
                            }
                            placeholder="0"
                            className={`${monoInputClass} pr-8`}
                          />
                          <span className="text-xs text-slate-400 absolute right-3 top-1/2 -translate-y-1/2">
                            g
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Preço do rolo (R$)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={mat.spoolPrice}
                          onChange={(e) =>
                            handleUpdateMaterial(mat.id, {
                              spoolPrice: e.target.value,
                            })
                          }
                          placeholder="Ex.: 119,90"
                          className={monoInputClass}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Peso do rolo (g)
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={mat.spoolWeightGrams}
                            onChange={(e) =>
                              handleUpdateMaterial(mat.id, {
                                spoolWeightGrams: e.target.value,
                              })
                            }
                            placeholder="1000"
                            className={`${monoInputClass} pr-8`}
                          />
                          <span className="text-xs text-slate-400 absolute right-3 top-1/2 -translate-y-1/2">
                            g
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500">
                        Custo por grama:{" "}
                        <span className="font-mono tabular-nums font-medium text-slate-800">
                          {formatCurrency(detail?.costPerGram ?? 0)}/g
                        </span>
                      </span>
                      <span className="text-slate-600 font-medium">
                        Custo do material:{" "}
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatCurrency(detail?.totalCost ?? 0)}
                        </span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* SEÇÃO 3 — MÁQUINA E OPERAÇÃO */}
          <section className="surface-card rounded-xl border p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">3. Máquina e operação</h2>
                <p className="text-xs text-slate-500">
                  Energia elétrica, mão de obra, acabamentos e parâmetros opcionais da impressora
                </p>
              </div>
            </div>

            {/* Energia elétrica */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-800">Energia elétrica</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Potência média da impressora (W)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.printerPowerWatts}
                      onChange={(e) => updateProjectField("printerPowerWatts", e.target.value)}
                      placeholder="Ex.: 150"
                      className={`${monoInputClass} pr-9`}
                    />
                    <span className="text-xs text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2">
                      W
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tarifa de energia elétrica (R$/kWh)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.electricityRatePerKwh}
                    onChange={(e) => updateProjectField("electricityRatePerKwh", e.target.value)}
                    placeholder="Ex.: 0,85"
                    className={monoInputClass}
                  />
                </div>
              </div>

              <div className="surface-recessed rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">
                  Consumo estimado:{" "}
                  <span className="font-mono tabular-nums font-medium text-slate-800">
                    {result.energyConsumedKwh.toFixed(2)} kWh
                  </span>
                </span>
                <span className="text-slate-600 font-medium">
                  Custo energético:{" "}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrency(result.totalEnergyCost)}
                  </span>
                </span>
              </div>
            </div>

            {/* Custos operacionais */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-800">Custos operacionais</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Valor da hora de mão de obra (R$/h)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.laborHourlyRate}
                    onChange={(e) => updateProjectField("laborHourlyRate", e.target.value)}
                    placeholder="Ex.: 35,00"
                    className={monoInputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tempo de acabamento por peça (min)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.finishingMinutesPerPiece}
                      onChange={(e) =>
                        updateProjectField("finishingMinutesPerPiece", e.target.value)
                      }
                      placeholder="Ex.: 15"
                      className={`${monoInputClass} pr-11`}
                    />
                    <span className="text-xs text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2">
                      min
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Custo de embalagem por peça (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.packagingCostPerPiece}
                    onChange={(e) => updateProjectField("packagingCostPerPiece", e.target.value)}
                    placeholder="0,00"
                    className={monoInputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Outros insumos e acabamentos por peça (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.otherSuppliesPerPiece}
                    onChange={(e) => updateProjectField("otherSuppliesPerPiece", e.target.value)}
                    placeholder="0,00"
                    className={monoInputClass}
                  />
                </div>
              </div>
            </div>

            {/* Custos avançados (seção recolhível) */}
            <div className="pt-2 border-t border-slate-100">
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setAdvancedOpen((prev) => !prev)}
                aria-expanded={advancedOpen}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/80 hover:bg-slate-100/80 border border-slate-200/80 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-800">
                    Custos avançados da impressora e perdas (opcional)
                  </span>
                  <span className="block text-[11px] text-slate-500 mt-0.5">
                    Depreciação por hora, reserva de manutenção e margem para falhas
                  </span>
                </div>
                {advancedOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                )}
              </Button>

              {advancedOpen && (
                <div className="mt-3.5 p-4 rounded-xl surface-recessed space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Aquisição da impressora (R$)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.printerAcquisitionValue}
                        onChange={(e) =>
                          updateProjectField("printerAcquisitionValue", e.target.value)
                        }
                        placeholder="Ex.: 4200,00"
                        className={monoInputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Valor residual (R$)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.printerResidualValue}
                        onChange={(e) => updateProjectField("printerResidualValue", e.target.value)}
                        placeholder="Ex.: 1000,00"
                        className={monoInputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Vida útil estimada (horas)
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={form.printerUsefulLifeHours}
                          onChange={(e) =>
                            updateProjectField("printerUsefulLifeHours", e.target.value)
                          }
                          placeholder="Ex.: 4000"
                          className={`${monoInputClass} pr-8`}
                        />
                        <span className="text-xs text-slate-400 absolute right-3 top-1/2 -translate-y-1/2">
                          h
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Reserva de manutenção por hora (R$/h)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.maintenanceReservePerHour}
                        onChange={(e) =>
                          updateProjectField("maintenanceReservePerHour", e.target.value)
                        }
                        placeholder="Ex.: 0,50"
                        className={monoInputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Percentual de falhas e desperdícios (%)
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          value={form.failureWastePercent}
                          onChange={(e) =>
                            updateProjectField("failureWastePercent", e.target.value)
                          }
                          placeholder="Ex.: 5"
                          className={`${monoInputClass} pr-9`}
                        />
                        <span className="text-xs text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2">
                          %
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      Depreciação calculada por hora:{" "}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {formatCurrency(result.depreciationPerHour)}/h
                      </strong>
                    </span>
                    <span>
                      Total depreciação + manutenção:{" "}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {formatCurrency(result.totalDepreciationCost + result.totalMaintenanceCost)}
                      </strong>
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* SEÇÃO 4 — VENDA E MARGEM */}
          <section className="surface-card rounded-xl border p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">4. Venda e margem</h2>
                <p className="text-xs text-slate-500">
                  A margem representa o percentual de lucro líquido sobre o preço final de venda
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Margem de lucro desejada (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="99.9"
                    step="0.1"
                    value={form.desiredProfitMarginPercent}
                    onChange={(e) =>
                      updateProjectField("desiredProfitMarginPercent", e.target.value)
                    }
                    placeholder="30"
                    className={`${monoInputClass} pr-9`}
                  />
                  <span className="text-xs text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2">
                    %
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Desconto planejado (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="99"
                    step="0.1"
                    value={form.plannedDiscountPercent}
                    onChange={(e) => updateProjectField("plannedDiscountPercent", e.target.value)}
                    placeholder="0"
                    className={`${monoInputClass} pr-9`}
                  />
                  <span className="text-xs text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2">
                    %
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Comissão de marketplace (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={form.marketplaceCommissionPercent}
                    onChange={(e) =>
                      updateProjectField("marketplaceCommissionPercent", e.target.value)
                    }
                    placeholder="0"
                    className={`${monoInputClass} pr-9`}
                  />
                  <span className="text-xs text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2">
                    %
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Taxa de pagamento (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={form.paymentFeePercent}
                    onChange={(e) => updateProjectField("paymentFeePercent", e.target.value)}
                    placeholder="0"
                    className={`${monoInputClass} pr-9`}
                  />
                  <span className="text-xs text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2">
                    %
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Imposto sobre venda (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={form.salesTaxPercent}
                    onChange={(e) => updateProjectField("salesTaxPercent", e.target.value)}
                    placeholder="0"
                    className={`${monoInputClass} pr-9`}
                  />
                  <span className="text-xs text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2">
                    %
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tarifa fixa de venda (R$)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.fixedSellingFee}
                  onChange={(e) => updateProjectField("fixedSellingFee", e.target.value)}
                  placeholder="0,00"
                  className={monoInputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Frete pago pelo vendedor (R$)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.sellerShippingCost}
                  onChange={(e) => updateProjectField("sellerShippingCost", e.target.value)}
                  placeholder="0,00"
                  className={monoInputClass}
                />
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: REAL-TIME SUMMARY */}
        <aside className="xl:col-span-5 surface-card rounded-xl border p-5 sm:p-6 space-y-5 order-2 xl:sticky xl:top-6">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-blue-600">Resumo em tempo real</p>
              <h3 className="text-base sm:text-lg font-semibold text-slate-900 mt-0.5 truncate">
                {form.projectName.trim() || "Projeto sem título"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {result.quantity} {result.quantity === 1 ? "peça" : "peças"} ·{" "}
                {result.totalMaterialGramsEntered.toFixed(0)} g de filamento ·{" "}
                {formatDurationHours(result.totalPrintHours)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl icon-pedestal icon-pedestal-blue flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
          </div>

          {!result.isValid && result.validationErrors.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-700">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Ajuste os campos abaixo para calcular:</span>
              </div>
              <ul className="text-xs text-rose-600 space-y-1 pl-6 list-disc">
                {result.validationErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Highlighted Selling Price Card */}
          <div className="rounded-xl bg-blue-50/70 border border-blue-200/90 p-5 space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_4px_12px_-4px_rgba(37,99,235,0.14)]">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs font-semibold text-blue-700">
                Preço de venda sugerido por peça
              </span>
              <span className="text-xs font-mono tabular-nums font-medium text-blue-700">
                Margem: {formatPercent(result.calculatedMarginPercent)}
              </span>
            </div>

            <p className="text-3xl sm:text-4xl font-mono tabular-nums font-bold text-blue-700 tracking-tight">
              {result.isValid ? formatCurrency(result.suggestedPricePerPiece) : "R$ —"}
            </p>

            <div className="pt-3 border-t border-blue-200/70 flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-600 font-medium">
                Preço total do pedido ({result.quantity}x)
              </span>
              <span className="font-mono tabular-nums text-base font-bold text-slate-900">
                {result.isValid ? formatCurrency(result.suggestedPriceTotal) : "R$ —"}
              </span>
            </div>

            {result.isValid && result.plannedDiscountPercent > 0 && (
              <div className="pt-2 border-t border-blue-200/60 text-xs text-slate-600 flex items-center justify-between gap-2">
                <span>Preço antes do desconto ({result.plannedDiscountPercent}%)</span>
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  {formatCurrency(result.listPriceBeforeDiscountPerPiece)}/un (
                  {formatCurrency(result.listPriceBeforeDiscountTotal)})
                </span>
              </div>
            )}
          </div>

          {/* Core KPIs Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="surface-recessed rounded-xl p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Custo por peça</p>
              <p className="mt-1 text-base font-mono tabular-nums font-semibold text-slate-900">
                {formatCurrency(result.productionCostPerPiece)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Produção unitária</p>
            </div>

            <div className="surface-recessed rounded-xl p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Custo total de produção</p>
              <p className="mt-1 text-base font-mono tabular-nums font-semibold text-slate-900">
                {formatCurrency(result.productionCostTotal)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Lote completo</p>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_2px_6px_-2px_rgba(16,185,129,0.12)]">
              <p className="text-[11px] font-medium text-emerald-700">Lucro estimado por peça</p>
              <p className="mt-1 text-base font-mono tabular-nums font-semibold text-emerald-700">
                {result.isValid ? formatCurrency(result.estimatedProfitPerPiece) : "R$ —"}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-700/80">Líquido unitário</p>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_2px_6px_-2px_rgba(16,185,129,0.12)]">
              <p className="text-[11px] font-medium text-emerald-700">Lucro total estimado</p>
              <p className="mt-1 text-base font-mono tabular-nums font-semibold text-emerald-700">
                {result.isValid ? formatCurrency(result.estimatedProfitTotal) : "R$ —"}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-700/80">
                Margem: {formatPercent(result.calculatedMarginPercent)}
              </p>
            </div>
          </div>

          {/* Quick Sub-Summary */}
          <div className="surface-recessed rounded-xl p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Materiais utilizados</span>
              <span className="font-mono tabular-nums font-medium text-slate-800">
                {formatCurrency(result.totalMaterialCost)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Energia elétrica</span>
              <span className="font-mono tabular-nums font-medium text-slate-800">
                {formatCurrency(result.totalEnergyCost)}
              </span>
            </div>
            {result.totalSellingFees > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Taxas e impostos de venda</span>
                <span className="font-mono tabular-nums font-medium text-slate-800">
                  {formatCurrency(result.totalSellingFees)}
                </span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between font-semibold">
              <span className="text-slate-800">Margem de lucro calculada</span>
              <span className="font-mono tabular-nums text-blue-700">
                {formatPercent(result.calculatedMarginPercent)}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* SECTION 5 — COMPOSIÇÃO DOS CUSTOS ("Para onde vai cada centavo") */}
      <section className="surface-card rounded-xl border p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900">
              Para onde vai cada centavo
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Composição real de custos, taxas e lucro por peça e para o pedido completo
            </p>
          </div>
          {result.isValid && result.suggestedPriceTotal > 0 && (
            <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
              Base: {formatCurrency(result.suggestedPriceTotal)} (100,0%)
            </span>
          )}
        </div>

        {/* Visual Composition Proportion Bar */}
        {result.isValid && result.suggestedPriceTotal > 0 && (
          <div className="space-y-2">
            <div className="h-3 w-full rounded-full overflow-hidden bg-slate-100 shadow-[inset_0_1px_2px_rgba(15,23,42,0.12)] flex">
              {result.totalMaterialCost > 0 && (
                <div
                  title={`Materiais: ${formatPercent(
                    (result.totalMaterialCost / result.suggestedPriceTotal) * 100,
                  )}`}
                  style={{
                    width: `${(result.totalMaterialCost / result.suggestedPriceTotal) * 100}%`,
                  }}
                  className="bg-blue-600 h-full"
                />
              )}
              {result.totalEnergyCost > 0 && (
                <div
                  title={`Energia: ${formatPercent(
                    (result.totalEnergyCost / result.suggestedPriceTotal) * 100,
                  )}`}
                  style={{
                    width: `${(result.totalEnergyCost / result.suggestedPriceTotal) * 100}%`,
                  }}
                  className="bg-amber-500 h-full"
                />
              )}
              {result.productionCostTotal - result.totalMaterialCost - result.totalEnergyCost >
                0 && (
                <div
                  title="Operação e máquina"
                  style={{
                    width: `${
                      ((result.productionCostTotal -
                        result.totalMaterialCost -
                        result.totalEnergyCost) /
                        result.suggestedPriceTotal) *
                      100
                    }%`,
                  }}
                  className="bg-indigo-500 h-full"
                />
              )}
              {result.totalSellingFees + result.sellerShippingCost > 0 && (
                <div
                  title="Taxas de venda e envio"
                  style={{
                    width: `${
                      ((result.totalSellingFees + result.sellerShippingCost) /
                        result.suggestedPriceTotal) *
                      100
                    }%`,
                  }}
                  className="bg-rose-500 h-full"
                />
              )}
              {result.estimatedProfitTotal > 0 && (
                <div
                  title={`Lucro: ${formatPercent(result.calculatedMarginPercent)}`}
                  style={{
                    width: `${(result.estimatedProfitTotal / result.suggestedPriceTotal) * 100}%`,
                  }}
                  className="bg-emerald-500 h-full"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                Materiais
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                Energia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                Operação e máquina
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                Taxas e frete
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Lucro
              </span>
            </div>
          </div>
        )}

        {/* Desktop Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-4">Componente</th>
                <th className="py-2.5 px-4 text-right">Por peça</th>
                <th className="py-2.5 px-4 text-right">Pedido completo</th>
                <th className="py-2.5 pl-4 text-right">% do preço</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.breakdownRows.map((row) => {
                const isSubtotal = row.category === "subtotal";
                const isProfit = row.category === "profit";
                return (
                  <tr
                    key={row.id}
                    className={
                      isProfit
                        ? "bg-emerald-50/60 font-semibold"
                        : isSubtotal
                          ? "bg-slate-50/80 font-semibold"
                          : "hover:bg-slate-50/50"
                    }
                  >
                    <td className="py-3 pr-4">
                      <span className={isProfit ? "text-emerald-700" : "text-slate-900"}>
                        {row.label}
                      </span>
                      {row.detail && (
                        <span className="block text-xs font-normal text-slate-500 mt-0.5">
                          {row.detail}
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        isProfit ? "text-emerald-700" : "text-slate-800"
                      }`}
                    >
                      {formatCurrency(row.perPiece)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        isProfit ? "text-emerald-700" : "text-slate-900"
                      }`}
                    >
                      {formatCurrency(row.totalOrder)}
                    </td>
                    <td
                      className={`py-3 pl-4 text-right font-mono tabular-nums ${
                        isProfit ? "text-emerald-700" : "text-slate-600"
                      }`}
                    >
                      {formatPercent(row.sharePercent)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Cards (no horizontal overflow) */}
        <div className="sm:hidden space-y-2.5">
          {result.breakdownRows.map((row) => {
            const isSubtotal = row.category === "subtotal";
            const isProfit = row.category === "profit";
            return (
              <div
                key={row.id}
                className={`rounded-xl border p-3.5 space-y-2 ${
                  isProfit
                    ? "border-emerald-200/80 bg-emerald-50/60"
                    : isSubtotal
                      ? "border-slate-200 bg-slate-50/80"
                      : "border-slate-200/80 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        isProfit ? "text-emerald-700" : "text-slate-900"
                      }`}
                    >
                      {row.label}
                    </p>
                    {row.detail && <p className="text-xs text-slate-500 mt-0.5">{row.detail}</p>}
                  </div>
                  <span
                    className={`text-xs font-mono tabular-nums font-semibold ${
                      isProfit ? "text-emerald-700" : "text-slate-600"
                    }`}
                  >
                    {formatPercent(row.sharePercent)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 text-xs">
                  <div>
                    <span className="block text-[11px] text-slate-500">Por peça</span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        isProfit ? "text-emerald-700" : "text-slate-900"
                      }`}
                    >
                      {formatCurrency(row.perPiece)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] text-slate-500">Pedido completo</span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        isProfit ? "text-emerald-700" : "text-slate-900"
                      }`}
                    >
                      {formatCurrency(row.totalOrder)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
