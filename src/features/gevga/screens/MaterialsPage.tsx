import { optionalField } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useMemo, useState } from "react";
import { AlertTriangle, Edit3, History, Plus, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { Modal } from "../components/ui/Modal";
import { PriceHistoryChart } from "../components/charts/PriceHistoryChart";
import { SupplierSelector } from "../components/finance/SupplierSelector";
import { FilamentType, MaterialItem, SupplierItem } from "../types";
import { formatCurrency, formatDateBR, formatWeight } from "../utils/format";
import { materialStockPercent } from "../utils/material-stock";
import { validateMaterialDebit } from "../utils/material-consumption";

interface MaterialsPageProps {
  materials: MaterialItem[];
  suppliers: SupplierItem[];
  supplierPurchaseCounts?: Record<string, number>;
  onAddMaterial: (mat: Omit<MaterialItem, "id" | "purchaseHistory">) => void;
  onUpdateMaterial: (material: MaterialItem) => void;
  onDeleteMaterial: (materialId: string) => void;
  onDebitMaterial: (materialId: string, reason: string, grams: number) => void;
  onSaveSupplier: (data: Omit<SupplierItem, "id" | "createdAt">, editId?: string) => SupplierItem;
}

const FILAMENT_TYPES: FilamentType[] = ["PLA", "PETG", "ABS", "TPU", "Resina", "ASA"];

export function MaterialsPage({
  materials,
  suppliers,
  supplierPurchaseCounts = {},
  onAddMaterial,
  onUpdateMaterial,
  onDeleteMaterial,
  onDebitMaterial,
  onSaveSupplier,
}: MaterialsPageProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"todos" | FilamentType>("todos");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [modalResetKey, setModalResetKey] = useState(0);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialItem | null>(null);

  const [editingMaterial, setEditingMaterial] = useState<MaterialItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MaterialItem | null>(null);
  const [debitMaterialId, setDebitMaterialId] = useState<string | null>(null);
  const [debitReason, setDebitReason] = useState("");
  const [debitGrams, setDebitGrams] = useState("");
  const debitTarget = materials.find(material => material.id === debitMaterialId);
  const debitError = debitTarget && debitGrams !== ""
    ? validateMaterialDebit(debitTarget.availableStockGrams, Number(debitGrams)) : null;
  const historyMaterial = materials.find(material => material.id === selectedMaterial?.id);

  // Form state
  const [name, setName] = useState("");
  const [filamentType, setFilamentType] = useState<FilamentType>("PLA");
  const [colorName, setColorName] = useState("");
  const [colorHex, setColorHex] = useState("#2563EB");
  const [packageWeightGrams, setPackageWeightGrams] = useState("1000");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [supplier, setSupplier] = useState("");
  const [availableStockGrams, setAvailableStockGrams] = useState("1000");

  const filtered = useMemo(() => {
    return materials.filter((item) => {
      if (typeFilter !== "todos" && item.filamentType !== typeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.colorName.toLowerCase().includes(q) ||
          item.supplier.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [materials, search, typeFilter]);

  const openCreateModal = () => {
    setEditingMaterial(null);
    setName("");
    setFilamentType("PLA");
    setColorName("");
    setColorHex("#2563EB");
    setPackageWeightGrams("1000");
    setPurchasePrice("");
    setSupplierId("");
    setSupplier("");
    setAvailableStockGrams("1000");
    setModalResetKey((k) => k + 1);
    setCreateOpen(true);
  };

  const openEditModal = (material: MaterialItem) => {
    setEditingMaterial(material);
    setName(material.name);
    setFilamentType(material.filamentType);
    setColorName(material.colorName);
    setColorHex(material.colorHex);
    setPackageWeightGrams(String(material.packageWeightGrams));
    setPurchasePrice(String(material.purchasePrice));
    setSupplierId(material.supplierId ?? "");
    setSupplier(material.supplier);
    setAvailableStockGrams(String(material.availableStockGrams));
    setModalResetKey((k) => k + 1);
    setCreateOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const data: Omit<MaterialItem, "id" | "purchaseHistory"> = {
      name: name.trim(),
      filamentType,
      colorName: colorName.trim() || "Padrão",
      colorHex,
      packageWeightGrams: Number(packageWeightGrams) || 1000,
      purchasePrice: Number(purchasePrice.replace(",", ".")) || 0,
      ...optionalField("supplierId", supplierId || undefined),
      supplier: supplier.trim() || "Fornecedor padrão",
      availableStockGrams: Number(availableStockGrams) || 0,
      minStockGrams: editingMaterial?.minStockGrams ?? 800,
    };
    if (editingMaterial) {
      onUpdateMaterial({ ...data, id: editingMaterial.id, purchaseHistory: editingMaterial.purchaseHistory });
    } else {
      onAddMaterial(data);
    }
    setName("");
    setColorName("");
    setPurchasePrice("");
    setSupplierId("");
    setSupplier("");
    setCreateOpen(false);
  };

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Toolbar */}
      <div className="surface-card rounded-xl border p-3 sm:p-4 space-y-2.5 sm:space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar material por nome, cor ou fornecedor..."
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-label={mobileFiltersOpen ? "Ocultar filtros" : "Abrir filtros"}
              aria-expanded={mobileFiltersOpen}
              className={`md:hidden min-h-[44px] min-w-[44px] px-3 rounded-xl border inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                mobileFiltersOpen || typeFilter !== "todos"
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {typeFilter !== "todos" && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-semibold inline-flex items-center justify-center leading-none">
                  1
                </span>
              )}
            </Button>
          </div>

          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo material</span>
          </Button>
        </div>

        {mobileFiltersOpen && (
          <div className="md:hidden rounded-xl surface-recessed p-2.5 flex flex-wrap items-center gap-1.5">
            {(["todos", ...FILAMENT_TYPES] as const).map((t) => (
              <Button
                variant="migration"
                size="migration"
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  typeFilter === t
                    ? "bg-blue-600 text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {t === "todos" ? "Todos os tipos" : t}
              </Button>
            ))}
          </div>
        )}

        <div className="hidden md:flex items-center gap-1.5 overflow-x-auto pb-1">
          {(["todos", ...FILAMENT_TYPES] as const).map((t) => (
            <Button
              variant="migration"
              size="migration"
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                typeFilter === t
                  ? "bg-blue-600 text-white"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t === "todos" ? "Todos os tipos" : t}
            </Button>
          ))}
        </div>
      </div>

      {/* Materials Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
          Nenhum material encontrado com o filtro selecionado.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {filtered.map((mat) => {
            const isLowStock = mat.availableStockGrams < mat.minStockGrams;
            const stockPercent = materialStockPercent(mat);
            return (
              <div
                key={mat.id}
                className="surface-card surface-card-interactive rounded-xl border p-3.5 sm:p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                      <span
                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-black/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-2px_3px_rgba(0,0,0,0.18),0_3px_8px_-2px_rgba(15,23,42,0.18)] shrink-0 mt-0.5"
                        style={{ backgroundColor: mat.colorHex }}
                        aria-label={`Cor ${mat.colorName}`}
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-[15px] font-semibold text-slate-900 truncate">
                          {mat.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {mat.filamentType} · {mat.colorName}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 shrink-0">
                      {formatCurrency(mat.purchasePrice)}
                    </span>
                  </div>

                  <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3.5 border-t border-slate-100 grid grid-cols-2 gap-2.5 sm:gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block">Embalagem</span>
                      <span className="font-mono tabular-nums font-medium text-slate-800">
                        {formatWeight(mat.packageWeightGrams)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Fornecedor</span>
                      <span className="font-medium text-slate-800 truncate block">
                        {mat.supplier}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-slate-400">Estoque disponível</span>
                        <span
                          className={`font-mono tabular-nums font-semibold inline-flex items-center gap-1 ${
                            isLowStock ? "text-amber-700" : "text-slate-900"
                          }`}
                        >
                          {isLowStock && <AlertTriangle className="w-3.5 h-3.5" />}
                          {formatWeight(mat.availableStockGrams)}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden" role="progressbar" aria-label={`Estoque de ${mat.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={stockPercent}>
                        <div
                          className={`h-full rounded-full ${
                            isLowStock ? "bg-amber-500" : "bg-blue-600"
                          }`}
                          style={{
                            width: `${stockPercent}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1">
                  <span className="text-xs text-slate-400">
                    {mat.purchaseHistory.length} compra(s) registrada(s)
                  </span>
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={() => setSelectedMaterial(mat)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-blue-600 hover:bg-blue-50 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Histórico</span>
                  </Button>
                  <Button variant="migration" size="migration" type="button"
                    onClick={() => { setDebitMaterialId(mat.id); setDebitReason(""); setDebitGrams(""); }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-blue-600 hover:bg-blue-50 cursor-pointer">
                    Debitar
                  </Button>
                </div>
                <div className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-2">
                  <Button variant="migration" size="migration" type="button"
                    aria-label={`Editar material ${mat.name}`} onClick={() => openEditModal(mat)}
                    className="min-h-[44px] flex-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-2 cursor-pointer">
                    <Edit3 className="w-4 h-4" /> Editar
                  </Button>
                  <Button variant="migration" size="migration" type="button"
                    aria-label={`Excluir material ${mat.name}`} onClick={() => setDeleteTarget(mat)}
                    className="min-h-[44px] flex-1 rounded-lg border border-rose-200 text-xs font-medium text-rose-600 inline-flex items-center justify-center gap-2 cursor-pointer">
                    <Trash2 className="w-4 h-4" /> Excluir
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Novo / editar material */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={editingMaterial ? "Editar material / filamento" : "Novo material / filamento"}
        subtitle={editingMaterial ? "Atualize o cadastro sem alterar o histórico de compras" : "Cadastre um filamento ou resina para controle de estoque e compras"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="material-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Nome do material
            </label>
            <input id="material-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: PLA Silk Prata"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="material-type" className="block text-xs font-medium text-slate-700 mb-1.5">
                Tipo de filamento
              </label>
              <select id="material-type"
                value={filamentType}
                onChange={(e) => setFilamentType(e.target.value as FilamentType)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {FILAMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Cor</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  aria-label="Selecionar amostra de cor"
                  className="w-11 h-11 rounded-lg border border-slate-200 p-1 bg-white cursor-pointer shrink-0"
                />
                <input
                  aria-label="Nome da cor"
                  type="text"
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  placeholder="Ex.: Azul Cobalto"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="material-weight" className="block text-xs font-medium text-slate-700 mb-1.5">
                Peso da embalagem (g)
              </label>
              <input id="material-weight"
                type="number"
                min="100"
                value={packageWeightGrams}
                onChange={(e) => setPackageWeightGrams(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="material-price" className="block text-xs font-medium text-slate-700 mb-1.5">
                Preço de compra (R$)
              </label>
              <input id="material-price"
                type="number"
                step="0.01"
                min="0"
                required
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="119,00"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="material-stock" className="block text-xs font-medium text-slate-700 mb-1.5">
                Estoque disponível (g)
              </label>
              <input id="material-stock"
                type="number"
                min="0"
                value={availableStockGrams}
                onChange={(e) => setAvailableStockGrams(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Fornecedor (opcional)
            </label>
            <SupplierSelector
              suppliers={suppliers}
              supplierPurchaseCounts={supplierPurchaseCounts}
              selectedSupplierId={supplierId}
              fallbackSupplierName={supplier}
              onSelectSupplier={(id, selectedName) => {
                setSupplierId(id);
                setSupplier(selectedName);
              }}
              onSaveSupplier={onSaveSupplier}
              resetKey={modalResetKey}
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => setCreateOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              variant="migration"
              size="migration"
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
            >
              {editingMaterial ? "Salvar alterações" : "Salvar material"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(debitTarget)} onClose={() => setDebitMaterialId(null)}
        title={debitTarget ? `Debitar — ${debitTarget.name}` : "Debitar filamento"}
        subtitle="Registre a quantidade de filamento usada" maxWidthClass="sm:max-w-md">
        {debitTarget && <form className="space-y-4" onSubmit={event => {
          event.preventDefault();
          if (debitGrams === "" || validateMaterialDebit(debitTarget.availableStockGrams, Number(debitGrams))) return;
          onDebitMaterial(debitTarget.id, debitReason, Number(debitGrams));
          setDebitMaterialId(null);
        }}>
          <p className="text-sm text-slate-600">Estoque disponível: <strong>{debitTarget.availableStockGrams.toLocaleString("pt-BR")} g</strong></p>
          <div>
            <label htmlFor="debit-reason" className="block text-xs font-medium text-slate-700 mb-1.5">Nome / Motivo</label>
            <input id="debit-reason" type="text" value={debitReason} onChange={event => setDebitReason(event.target.value)}
              placeholder="Ex.: nome da peça, pedido ou teste"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label htmlFor="debit-grams" className="block text-xs font-medium text-slate-700 mb-1.5">Gramas usadas (g)</label>
            <input id="debit-grams" type="number" required min="0.000001" step="any" max={debitTarget.availableStockGrams}
              value={debitGrams} onChange={event => setDebitGrams(event.target.value)} aria-describedby="debit-feedback"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm" />
          </div>
          <p id="debit-feedback" role={debitError ? "alert" : undefined} className={`text-sm ${debitError ? "text-rose-600" : "text-slate-600"}`}>
            {debitError ?? `Após o débito: ${(debitTarget.availableStockGrams - (Number(debitGrams) || 0)).toLocaleString("pt-BR")} g`}
          </p>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <Button variant="migration" size="migration" type="button" onClick={() => setDebitMaterialId(null)}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-sm cursor-pointer">Cancelar</Button>
            <Button variant="migration" size="migration" type="submit" disabled={debitGrams === "" || Boolean(debitError)}
              className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-sm font-medium disabled:opacity-50 cursor-pointer">Confirmar débito</Button>
          </div>
        </form>}
      </Modal>

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}
        title="Excluir material / filamento" subtitle="Confirme antes de remover o cadastro" maxWidthClass="sm:max-w-md">
        {deleteTarget && <div className="space-y-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 space-y-2">
            <p className="text-sm font-semibold text-slate-900">{deleteTarget.name}</p>
            <p className="text-sm text-slate-700">O material e seus históricos de compras e retiradas serão excluídos definitivamente. Essa ação não pode ser desfeita.</p>
            <p className="text-xs text-slate-600">Produtos, pedidos e lançamentos financeiros não serão alterados.</p>
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <Button variant="migration" size="migration" type="button" onClick={() => setDeleteTarget(null)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-sm cursor-pointer">Cancelar</Button>
            <Button variant="migration" size="migration" type="button" onClick={() => {
              onDeleteMaterial(deleteTarget.id);
              setDeleteTarget(null);
            }} className="min-h-[44px] rounded-xl bg-rose-600 px-4 text-sm font-medium text-white cursor-pointer">Confirmar exclusão</Button>
          </div>
        </div>}
      </Modal>

      {/* Modal: Histórico de compras e variação de preço do material */}
      <Modal
        open={!!selectedMaterial}
        onClose={() => setSelectedMaterial(null)}
        title={selectedMaterial ? `Histórico — ${selectedMaterial.name}` : "Histórico"}
        subtitle="Compras e retiradas de filamento"
        maxWidthClass="sm:max-w-xl"
      >
        {historyMaterial && (
          <div className="space-y-5">
            <h3 className="text-sm font-semibold text-slate-900">Histórico de compras</h3>
            <PriceHistoryChart
              points={historyMaterial.purchaseHistory.map((h) => ({
                date: h.date,
                value: h.unitPrice,
              }))}
              height={175}
            />

            <div className="pt-4 border-t border-slate-100 divide-y divide-slate-100">
              {[...historyMaterial.purchaseHistory]
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((rec) => (
                  <div key={rec.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono tabular-nums font-medium text-slate-800">
                        {formatDateBR(rec.date)}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {rec.supplier} · {rec.quantityRolls} rolo(s)
                      </p>
                    </div>
                    <span className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(rec.unitPrice)} / un
                    </span>
                  </div>
                ))}
            </div>
            <section className="border-t border-slate-100 pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Histórico de retiradas / consumo</h3>
              {!(historyMaterial.consumptionHistory?.length) && <p className="text-sm text-slate-500">Nenhuma retirada registrada.</p>}
              {[...(historyMaterial.consumptionHistory ?? [])].sort((a, b) => b.date.localeCompare(a.date)).map(record => (
                <div key={record.id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">{new Date(record.date).toLocaleString("pt-BR")}</p>
                    <p className="text-sm text-slate-800 break-words">{record.reason || "Sem motivo informado"}</p>
                  </div>
                  <span className="text-sm font-mono font-semibold text-slate-900 shrink-0">−{record.grams.toLocaleString("pt-BR")} g</span>
                </div>
              ))}
            </section>
          </div>
        )}
      </Modal>
    </div>
  );
}
