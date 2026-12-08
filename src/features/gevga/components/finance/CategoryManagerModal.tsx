import { Button } from "@/components/ui/button";
import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Edit3, Palette, Plus, Trash2, X } from "lucide-react";
import { Modal } from "../ui/Modal";
import { CategoryItem } from "../../types";

export const CATEGORY_COLOR_PALETTE: { label: string; hex: string }[] = [
  { label: "Azul", hex: "#2563EB" },
  { label: "Esmeralda", hex: "#10B981" },
  { label: "Ciano", hex: "#06B6D4" },
  { label: "Índigo", hex: "#6366F1" },
  { label: "Violeta", hex: "#8B5CF6" },
  { label: "Rosa", hex: "#EC4899" },
  { label: "Vermelho", hex: "#E11D48" },
  { label: "Laranja", hex: "#EA580C" },
  { label: "Âmbar", hex: "#F59E0B" },
  { label: "Ardósia", hex: "#64748B" },
];

export function getCategoryColor(categoryName: string, categories: CategoryItem[]): string {
  return categories.find((c) => c.name === categoryName)?.color || "#64748B";
}

interface CategoryManagerModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  placeholder: string;
  categories: CategoryItem[];
  onUpdateCategories: (next: CategoryItem[]) => void;
  onRemoveCategory?: (removedName: string, remaining: CategoryItem[]) => void;
  allowRename?: boolean;
  onRenameCategory?: (oldName: string, newName: string) => void;
  usageCountByCategory?: Record<string, number>;
  usageItemLabel?: string;
  onSaveCelebrate?: () => void;
}

export function CategoryManagerModal({
  open,
  onClose,
  title,
  subtitle,
  placeholder,
  categories,
  onUpdateCategories,
  onRemoveCategory,
  allowRename = false,
  onRenameCategory,
  usageCountByCategory,
  usageItemLabel = "item(ns)",
  onSaveCelebrate,
}: CategoryManagerModalProps) {
  const nextSuggestedColor = useMemo(() => {
    const used = new Set(categories.map((c) => c.color.toUpperCase()));
    const available = CATEGORY_COLOR_PALETTE.find((p) => !used.has(p.hex.toUpperCase()));
    return (
      available?.hex ||
      CATEGORY_COLOR_PALETTE[categories.length % CATEGORY_COLOR_PALETTE.length]?.hex ||
      CATEGORY_COLOR_PALETTE[0]?.hex ||
      ""
    );
  }, [categories]);

  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(nextSuggestedColor);
  const [editingColorFor, setEditingColorFor] = useState<string | null>(null);
  const [renamingFor, setRenamingFor] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState("");
  const [blockedDeleteNotice, setBlockedDeleteNotice] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryItem | null>(null);

  useEffect(() => {
    if (open) {
      setNewName("");
      setNewColor(nextSuggestedColor);
      setEditingColorFor(null);
      setRenamingFor(null);
      setRenameValue("");
      setRenameError("");
      setBlockedDeleteNotice(null);
      setDeleteTarget(null);
    }
  }, [open, nextSuggestedColor]);

  const handleAdd = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setNewName("");
      return;
    }
    const next = [...categories, { name: trimmed, color: newColor }];
    onUpdateCategories(next);
    onSaveCelebrate?.();
    setNewName("");
    setBlockedDeleteNotice(null);
    const usedAfter = new Set(next.map((c) => c.color.toUpperCase()));
    const nextColor =
      CATEGORY_COLOR_PALETTE.find((p) => !usedAfter.has(p.hex.toUpperCase()))?.hex ||
      CATEGORY_COLOR_PALETTE[next.length % CATEGORY_COLOR_PALETTE.length]?.hex ||
      nextSuggestedColor;
    setNewColor(nextColor);
  };

  const handleUpdateColor = (catName: string, color: string) => {
    const next = categories.map((c) => (c.name === catName ? { ...c, color } : c));
    onUpdateCategories(next);
    onSaveCelebrate?.();
  };

  const handleStartRename = (catName: string) => {
    setEditingColorFor(null);
    setBlockedDeleteNotice(null);
    setRenamingFor(catName);
    setRenameValue(catName);
    setRenameError("");
  };

  const handleConfirmRename = (oldName: string) => {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenameError("Informe um nome para a categoria.");
      return;
    }
    if (
      trimmed.toLowerCase() !== oldName.toLowerCase() &&
      categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      setRenameError("Já existe uma categoria com este nome.");
      return;
    }

    if (trimmed !== oldName) {
      const next = categories.map((c) => (c.name === oldName ? { ...c, name: trimmed } : c));
      onUpdateCategories(next);
      onRenameCategory?.(oldName, trimmed);
      onSaveCelebrate?.();
    }
    setRenamingFor(null);
    setRenameValue("");
    setRenameError("");
  };

  const handleRequestDelete = (cat: CategoryItem) => {
    const count = usageCountByCategory?.[cat.name] ?? 0;
    if (count > 0) {
      setBlockedDeleteNotice(
        `A categoria "${cat.name}" está vinculada a ${count} ${usageItemLabel} e não pode ser excluída enquanto estiver em uso.`,
      );
      return;
    }
    setBlockedDeleteNotice(null);
    setEditingColorFor(null);
    setRenamingFor(null);
    setDeleteTarget(cat);
  };

  const handleConfirmRemove = () => {
    if (!deleteTarget) return;
    const catName = deleteTarget.name;
    const remaining = categories.filter((c) => c.name !== catName);
    onUpdateCategories(remaining);
    if (editingColorFor === catName) {
      setEditingColorFor(null);
    }
    setDeleteTarget(null);
    onRemoveCategory?.(catName, remaining);
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        setDeleteTarget(null);
        onClose();
      }}
      title={deleteTarget ? "Excluir categoria" : title}
      subtitle={deleteTarget ? "Confirme antes de remover esta categoria do sistema" : subtitle}
      footer={
        deleteTarget ? undefined : (
          <div className="flex justify-end">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Concluir
            </Button>
          </div>
        )
      }
    >
      {deleteTarget ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-rose-50/70 border border-rose-200/80 p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full shrink-0 border border-slate-200"
                  style={{ backgroundColor: deleteTarget.color }}
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold text-slate-900 truncate">{deleteTarget.name}</p>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tem certeza que deseja excluir esta categoria? Ela deixará de aparecer nos filtros e
                nos novos cadastros.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={handleConfirmRemove}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Excluir categoria</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* New Category Form */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex items-center gap-2.5 flex-1">
                <span
                  className="w-4 h-4 rounded-full shrink-0 border border-slate-300"
                  style={{ backgroundColor: newColor }}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAdd();
                    }
                  }}
                  placeholder={placeholder}
                  className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={handleAdd}
                aria-label="Adicionar categoria"
                className="min-h-[42px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Incluir</span>
              </Button>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-medium text-slate-500">Cor da categoria</span>
              <div className="flex flex-wrap items-center gap-2">
                {CATEGORY_COLOR_PALETTE.map((swatch) => {
                  const selected = newColor.toUpperCase() === swatch.hex.toUpperCase();
                  return (
                    <Button
                      variant="migration"
                      size="migration"
                      key={swatch.hex}
                      type="button"
                      onClick={() => setNewColor(swatch.hex)}
                      title={swatch.label}
                      aria-label={`Selecionar cor ${swatch.label}`}
                      aria-pressed={selected}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                        selected
                          ? "ring-2 ring-offset-2 ring-blue-600 scale-105"
                          : "hover:scale-105 border border-slate-200"
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-white drop-shadow-xs" />}
                    </Button>
                  );
                })}
                <label
                  title="Escolher outra cor"
                  className="w-7 h-7 rounded-full border border-dashed border-slate-300 bg-white hover:border-blue-500 flex items-center justify-center text-slate-500 hover:text-blue-600 cursor-pointer relative overflow-hidden"
                >
                  <Palette className="w-3.5 h-3.5 pointer-events-none" />
                  <input
                    type="color"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    aria-label="Escolher cor personalizada"
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                </label>
              </div>
            </div>
          </div>

          {blockedDeleteNotice && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{blockedDeleteNotice}</span>
            </div>
          )}

          {/* Category List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-medium text-slate-700">
                Categorias cadastradas ({categories.length})
              </span>
              <span>Clique na cor para alterar</span>
            </div>

            {categories.length === 0 ? (
              <div className="rounded-xl border border-slate-200/80 p-5 text-center text-xs text-slate-500">
                Nenhuma categoria cadastrada. Inclua uma acima.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                {categories.map((cat) => {
                  const isEditingColor = editingColorFor === cat.name;
                  const isRenaming = renamingFor === cat.name;
                  const usageCount = usageCountByCategory?.[cat.name] ?? 0;

                  return (
                    <div key={cat.name} className="bg-white">
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={() => {
                              setRenamingFor(null);
                              setEditingColorFor(isEditingColor ? null : cat.name);
                            }}
                            aria-label={`Alterar cor de ${cat.name}`}
                            aria-expanded={isEditingColor}
                            title="Clique para trocar a cor"
                            className={`w-6 h-6 rounded-full shrink-0 border border-slate-200 transition-transform cursor-pointer ${
                              isEditingColor
                                ? "ring-2 ring-offset-2 ring-blue-600 scale-105"
                                : "hover:scale-105"
                            }`}
                            style={{ backgroundColor: cat.color }}
                          />

                          {isRenaming ? (
                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={renameValue}
                                  onChange={(e) => {
                                    setRenameValue(e.target.value);
                                    setRenameError("");
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleConfirmRename(cat.name);
                                    } else if (e.key === "Escape") {
                                      setRenamingFor(null);
                                      setRenameError("");
                                    }
                                  }}
                                  autoFocus
                                  className="flex-1 min-h-[36px] px-2.5 py-1 rounded-lg border border-blue-400 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                                />
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => handleConfirmRename(cat.name)}
                                  aria-label="Salvar nome da categoria"
                                  className="min-h-[36px] min-w-[36px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center cursor-pointer"
                                >
                                  <Check className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="migration"
                                  size="migration"
                                  type="button"
                                  onClick={() => {
                                    setRenamingFor(null);
                                    setRenameError("");
                                  }}
                                  aria-label="Cancelar edição"
                                  className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                              {renameError && (
                                <p className="text-[11px] text-rose-600">{renameError}</p>
                              )}
                            </div>
                          ) : (
                            <div className="min-w-0 flex items-center gap-2">
                              <span className="text-sm font-medium text-slate-800 truncate">
                                {cat.name}
                              </span>
                              {usageCount > 0 && (
                                <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                                  ({usageCount})
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {!isRenaming && (
                          <div className="flex items-center gap-1 shrink-0">
                            {allowRename && (
                              <Button
                                variant="migration"
                                size="migration"
                                type="button"
                                onClick={() => handleStartRename(cat.name)}
                                aria-label={`Editar categoria ${cat.name}`}
                                title="Editar nome da categoria"
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </Button>
                            )}
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => handleRequestDelete(cat)}
                              aria-label={`Remover categoria ${cat.name}`}
                              title={
                                usageCount > 0
                                  ? `Em uso por ${usageCount} ${usageItemLabel}`
                                  : `Excluir categoria ${cat.name}`
                              }
                              className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                usageCount > 0
                                  ? "text-slate-300 hover:text-amber-600 hover:bg-amber-50"
                                  : "text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>

                      {isEditingColor && (
                        <div className="px-3.5 pb-3 pt-1 flex flex-wrap items-center gap-2 bg-slate-50/70 border-t border-slate-100">
                          {CATEGORY_COLOR_PALETTE.map((swatch) => {
                            const selected = cat.color.toUpperCase() === swatch.hex.toUpperCase();
                            return (
                              <Button
                                variant="migration"
                                size="migration"
                                key={swatch.hex}
                                type="button"
                                onClick={() => {
                                  handleUpdateColor(cat.name, swatch.hex);
                                  setEditingColorFor(null);
                                }}
                                title={swatch.label}
                                aria-label={`Definir cor ${swatch.label} para ${cat.name}`}
                                className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                                  selected
                                    ? "ring-2 ring-offset-1 ring-blue-600 scale-105"
                                    : "hover:scale-105 border border-slate-200"
                                }`}
                                style={{ backgroundColor: swatch.hex }}
                              >
                                {selected && (
                                  <Check className="w-3 h-3 text-white drop-shadow-xs" />
                                )}
                              </Button>
                            );
                          })}
                          <label
                            title="Escolher cor personalizada"
                            className="w-6 h-6 rounded-full border border-dashed border-slate-300 bg-white hover:border-blue-500 flex items-center justify-center text-slate-500 hover:text-blue-600 cursor-pointer relative overflow-hidden"
                          >
                            <Palette className="w-3 h-3 pointer-events-none" />
                            <input
                              type="color"
                              value={cat.color}
                              onChange={(e) => handleUpdateColor(cat.name, e.target.value)}
                              aria-label={`Cor personalizada para ${cat.name}`}
                              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
