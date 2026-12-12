import { optionalField } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Box,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutGrid,
  List,
  MoreVertical,
  Plus,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
} from "lucide-react";
import { Modal } from "../components/ui/Modal";
import { ActiveStatusLabel } from "../components/ui/StatusText";
import { CategoryManagerModal, getCategoryColor } from "../components/finance/CategoryManagerModal";
import { CategoryItem, ProductItem, ProductStatus } from "../types";
import { formatCurrency } from "../utils/format";
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
import { canUploadPublicImage } from '../workspace.functions';
import { parseProductColors } from '../utils/product-colors';

type StorefrontVisibilityFilter = "todos" | "vitrine-ativos" | "vitrine-ocultos";

interface ProductsPageProps {
  products: ProductItem[];
  categories: CategoryItem[];
  productOrderCounts: Record<string, number>;
  onUpdateCategories: (nextCategories: CategoryItem[]) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onAddProduct: (product: Omit<ProductItem, "id">) => void;
  onUpdateProduct: (product: ProductItem) => void;
  onToggleStorefrontVisibility: (productId: string) => void;
  onDeleteProduct: (productId: string) => void;
  onSaveCelebrate?: () => void;
}

export function ProductsPage({
  products,
  categories,
  productOrderCounts,
  onUpdateCategories,
  onRenameCategory,
  onAddProduct,
  onUpdateProduct,
  onToggleStorefrontVisibility,
  onDeleteProduct,
  onSaveCelebrate,
}: ProductsPageProps) {
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("todas");
  const [visibilityFilter, setVisibilityFilter] = useState<StorefrontVisibilityFilter>("todos");
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    (visibilityFilter !== "todos" ? 1 : 0) + (categoryFilter !== "todas" ? 1 : 0);

  // Action dropdown menu
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  // Create / Edit Modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<ProductItem | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [availableColors, setAvailableColors] = useState("");
  const [category, setCategory] = useState(categories[0]?.name || "Organização");
  const [imageUrl, setImageUrl] = useState("");
  const [productionCost, setProductionCost] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [status, setStatus] = useState<ProductStatus>("Ativo");
  const [visibleInStorefront, setVisibleInStorefront] = useState(true);
  const [formError, setFormError] = useState("");
  const [uploading,setUploading]=useState(false);
  const checkImageUpload=useServerFn(canUploadPublicImage);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!openMenuId) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenuId(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [openMenuId]);

  const filterCategoryOptions = useMemo(() => {
    const names = new Set(categories.map((c) => c.name));
    products.forEach((p) => {
      if (p.category) names.add(p.category);
    });
    return Array.from(names);
  }, [categories, products]);

  const usageCountByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (visibilityFilter === "vitrine-ativos" && !p.visibleInStorefront) {
        return false;
      }
      if (visibilityFilter === "vitrine-ocultos" && p.visibleInStorefront) {
        return false;
      }
      if (categoryFilter !== "todas" && p.category !== categoryFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, visibilityFilter, categoryFilter, search]);

  const openCreateModal = () => {
    setOpenMenuId(null);
    setEditingProduct(null);
    setName("");
    setDescription("");
    setAvailableColors("");
    setCategory(categories[0]?.name || "Organização");
    setImageUrl("");
    setProductionCost("");
    setSalePrice("");
    setStatus("Ativo");
    setVisibleInStorefront(true);
    setFormError("");
    setFormModalOpen(true);
  };

  const openEditModal = (product: ProductItem) => {
    setOpenMenuId(null);
    setEditingProduct(product);
    setName(product.name);
    setDescription(product.description);
    setAvailableColors((product.availableColors ?? []).join(", "));
    setCategory(product.category || categories[0]?.name || "Organização");
    setImageUrl(product.imageUrl || "");
    setProductionCost(String(product.productionCost));
    setSalePrice(String(product.salePrice));
    setStatus(product.status);
    setVisibleInStorefront(product.visibleInStorefront);
    setFormError("");
    setFormModalOpen(true);
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type) || file.size>10*1024*1024) {
      setFormError('Escolha uma foto JPG, PNG, WebP ou GIF de até 10 MB.');return;
    }
    setUploading(true);setFormError('');
    try {
      const {userId}=await checkImageUpload();
      const extension=file.type.split('/')[1] ?? 'jpg';
      const path=`${userId}/${crypto.randomUUID()}.${extension}`;
      const {error}=await supabase.storage.from('product-images').upload(path,file,{contentType:file.type,upsert:false});
      if(error) throw new Error('Não foi possível enviar a foto.');
      setImageUrl(supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl);
    } catch(error) {setFormError(error instanceof Error?error.message:'Não foi possível enviar a foto.');}
    finally {setUploading(false);}
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(uploading) return;
    if (!name.trim()) {
      setFormError("Informe o nome do produto.");
      return;
    }
    const parsedCost = Number(productionCost.replace(",", "."));
    const parsedPrice = Number(salePrice.replace(",", "."));
    if (Number.isNaN(parsedCost) || parsedCost < 0) {
      setFormError("Informe um custo de produção válido.");
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setFormError("Informe um preço de venda válido.");
      return;
    }

    const payload: Omit<ProductItem, "id"> = {
      name: name.trim(),
      ...optionalField("imageUrl", imageUrl.trim() || undefined),
      description: description.trim() || "Produto impresso em 3D sob medida.",
      category,
      availableColors: parseProductColors(availableColors),
      productionCost: parsedCost || 0,
      salePrice: parsedPrice || 0,
      status,
      visibleInStorefront,
      estimatedPrintTime: editingProduct?.estimatedPrintTime || "4h 00m",
      weightGrams: editingProduct?.weightGrams || 150,
    };

    if (editingProduct) {
      onUpdateProduct({ ...payload, id: editingProduct.id });
    } else {
      onAddProduct(payload);
    }

    setFormModalOpen(false);
    setEditingProduct(null);
  };

  const renderActionMenu = (product: ProductItem) => {
    const isOpen = openMenuId === product.id;
    return (
      <div className="relative" ref={isOpen ? menuContainerRef : undefined}>
        <Button
          variant="migration"
          size="migration"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpenMenuId(isOpen ? null : product.id);
          }}
          aria-label={`Ações para ${product.name}`}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          className="min-h-[36px] min-w-[36px] -mr-1.5 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <MoreVertical className="w-4 h-4" />
        </Button>

        {isOpen && (
          <div
            role="menu"
            className="absolute right-0 top-full mt-1 w-52 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-30"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="migration"
              size="migration"
              type="button"
              role="menuitem"
              onClick={() => openEditModal(product)}
              className="w-full min-h-[40px] px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Editar</span>
            </Button>

            <Button
              variant="migration"
              size="migration"
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenuId(null);
                onToggleStorefrontVisibility(product.id);
              }}
              className="w-full min-h-[40px] px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
            >
              {product.visibleInStorefront ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Desativar na vitrine</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Ativar na vitrine</span>
                </>
              )}
            </Button>

            <div className="my-1 border-t border-slate-100" />

            <Button
              variant="migration"
              size="migration"
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenuId(null);
                setDeleteTarget(product);
              }}
              className="w-full min-h-[40px] px-3.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Excluir</span>
            </Button>
          </div>
        )}
      </div>
    );
  };

  const linkedOrdersForDelete = deleteTarget ? productOrderCounts[deleteTarget.id] || 0 : 0;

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
                placeholder="Buscar produto por nome ou categoria..."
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
                mobileFiltersOpen || activeFilterCount > 0
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-semibold inline-flex items-center justify-center leading-none">
                  {activeFilterCount}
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
            <span>Novo produto</span>
          </Button>
        </div>

        {/* Mobile Collapsible Filters */}
        {mobileFiltersOpen && (
          <div className="md:hidden rounded-xl surface-recessed p-2.5 space-y-2">
            <div
              role="tablist"
              aria-label="Filtrar por exibição na vitrine"
              className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {(
                [
                  { id: "todos", label: "Todos" },
                  { id: "vitrine-ativos", label: "Na vitrine" },
                  { id: "vitrine-ocultos", label: "Ocultos" },
                ] as { id: StorefrontVisibilityFilter; label: string }[]
              ).map((tab) => {
                const active = visibilityFilter === tab.id;
                return (
                  <Button
                    variant="migration"
                    size="migration"
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setVisibilityFilter(tab.id)}
                    className={`min-h-[34px] px-2 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </Button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filtrar por categoria"
                className="min-h-[40px] w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="todas">Todas as categorias</option>
                {filterCategoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setCategoriesOpen(true)}
                className="min-h-[40px] w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Tag className="w-3.5 h-3.5 text-blue-600" />
                <span>Categorias ({categories.length})</span>
              </Button>
            </div>

            {activeFilterCount > 0 && (
              <div className="flex justify-end">
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={() => {
                    setVisibilityFilter("todos");
                    setCategoryFilter("todas");
                  }}
                  className="text-xs font-medium text-blue-600 hover:underline px-1 py-0.5 cursor-pointer"
                >
                  Limpar filtros
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-0.5 sm:pt-1">
          <div className="hidden md:flex flex-wrap items-center gap-2">
            {/* Storefront visibility filter */}
            <div
              role="tablist"
              aria-label="Filtrar por exibição na vitrine"
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto"
            >
              {(
                [
                  { id: "todos", label: "Todos" },
                  { id: "vitrine-ativos", label: "Ativos na vitrine" },
                  { id: "vitrine-ocultos", label: "Ocultos da vitrine" },
                ] as { id: StorefrontVisibilityFilter; label: string }[]
              ).map((tab) => {
                const active = visibilityFilter === tab.id;
                return (
                  <Button
                    variant="migration"
                    size="migration"
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setVisibilityFilter(tab.id)}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </Button>
                );
              })}
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filtrar por categoria"
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="todas">Todas as categorias</option>
              {filterCategoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => setCategoriesOpen(true)}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Tag className="w-3.5 h-3.5 text-blue-600" />
              <span>Categorias ({categories.length})</span>
            </Button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <span className="text-xs text-slate-500 tabular-nums">
              {filtered.length} {filtered.length === 1 ? "produto" : "produtos"}
            </span>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setViewMode("cards")}
                aria-label="Visualização em cards"
                className={`min-h-[34px] min-w-[34px] px-2.5 rounded-md flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === "cards" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                <span className="hidden sm:inline">Cards</span>
              </Button>
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="Visualização em lista"
                className={`min-h-[34px] min-w-[34px] px-2.5 rounded-md flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === "list" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                }`}
              >
                <List className="w-4 h-4" />
                <span className="hidden sm:inline">Lista</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Products View */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
          Nenhum produto encontrado com os filtros selecionados.
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-5">
          {filtered.map((product) => {
            const categoryColor = getCategoryColor(product.category, categories);
            return (
              <article
                key={product.id}
                className="surface-card surface-card-interactive rounded-xl border overflow-visible flex flex-col min-w-0"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden relative rounded-t-xl">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover transition-opacity ${
                        product.visibleInStorefront ? "" : "opacity-75"
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-gradient-to-br from-slate-100 to-slate-200/70 p-3 sm:p-4 text-center">
                      <Box className="w-6 h-6 sm:w-8 sm:h-8 mb-1.5 sm:mb-2 text-slate-400" />
                      <span className="text-[11px] sm:text-xs font-medium text-slate-500 line-clamp-2">
                        {product.name}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-2.5 sm:p-5 flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <div className="flex items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 sm:gap-1.5 truncate min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: categoryColor }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{product.category}</span>
                      </span>

                      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                        <span className="hidden sm:inline-flex">
                          <ActiveStatusLabel status={product.status} />
                        </span>
                        {renderActionMenu(product)}
                      </div>
                    </div>

                    <div className="mt-0.5 sm:hidden">
                      <ActiveStatusLabel status={product.status} />
                    </div>

                    <h3 className="mt-1 sm:mt-1.5 text-xs sm:text-base font-semibold text-slate-900 leading-snug line-clamp-2 sm:line-clamp-none">
                      {product.name}
                    </h3>
                    <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-xs text-slate-500 leading-snug sm:leading-relaxed line-clamp-1 sm:line-clamp-2">
                      {product.description}
                    </p>

                    {!!product.availableColors?.length && (
                      <p className="mt-2 text-xs text-muted-foreground break-words">
                        Cores: {product.availableColors.join(", ")}
                      </p>
                    )}

                    <div className="mt-2 sm:mt-3 flex items-center gap-1.5 text-[11px] sm:text-xs">
                      {product.visibleInStorefront ? (
                        <span className="inline-flex items-center gap-1 sm:gap-1.5 text-emerald-700 font-medium">
                          <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                          <span className="truncate">Ativo na vitrine</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 sm:gap-1.5 text-slate-400 font-medium">
                          <EyeOff className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                          <span className="truncate">Oculto da vitrine</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 sm:gap-3">
                    <div className="flex items-baseline justify-between sm:block gap-2">
                      <span className="text-[10px] sm:text-[11px] text-slate-400 sm:block">
                        Custo<span className="hidden sm:inline"> de produção</span>
                      </span>
                      <span className="text-xs sm:text-sm font-mono tabular-nums text-slate-700 font-medium">
                        {formatCurrency(product.productionCost)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between sm:block sm:text-right gap-2">
                      <span className="text-[10px] sm:text-[11px] text-slate-400 sm:block">
                        <span className="sm:hidden">Venda</span>
                        <span className="hidden sm:inline">Preço de venda</span>
                      </span>
                      <span className="text-sm sm:text-lg font-mono tabular-nums font-semibold text-blue-700">
                        {formatCurrency(product.salePrice)}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="surface-card rounded-xl border overflow-visible">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                  <th className="py-3 px-5">Produto</th>
                  <th className="py-3 px-5">Categoria</th>
                  <th className="py-3 px-5">Situação</th>
                  <th className="py-3 px-5">Vitrine</th>
                  <th className="py-3 px-5 text-right">Custo</th>
                  <th className="py-3 px-5 text-right">Preço venda</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((product) => {
                  const categoryColor = getCategoryColor(product.category, categories);
                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                              <Box className="w-5 h-5 text-slate-400" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900">{product.name}</p>
                            <p className="text-xs text-slate-400 truncate max-w-xs">
                              {product.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: categoryColor }}
                            aria-hidden="true"
                          />
                          <span>{product.category}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <ActiveStatusLabel status={product.status} />
                      </td>
                      <td className="py-3.5 px-5 text-xs whitespace-nowrap">
                        {product.visibleInStorefront ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ativo</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-slate-400 font-medium">
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Oculto</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatCurrency(product.productionCost)}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-blue-700 whitespace-nowrap">
                        {formatCurrency(product.salePrice)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex justify-end">{renderActionMenu(product)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {filtered.map((product) => {
              const categoryColor = getCategoryColor(product.category, categories);
              return (
                <div key={product.id} className="p-4 flex items-start gap-3">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                      <Box className="w-6 h-6 text-slate-400" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {product.name}
                        </p>
                        {!!product.availableColors?.length && (
                          <p className="mt-1 text-xs text-muted-foreground break-words">
                            Cores: {product.availableColors.join(", ")}
                          </p>
                        )}
                        <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: categoryColor }}
                            aria-hidden="true"
                          />
                          <span>{product.category}</span>
                        </p>
                      </div>
                      {renderActionMenu(product)}
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2.5">
                        <ActiveStatusLabel status={product.status} />
                        <span
                          className={
                            product.visibleInStorefront
                              ? "text-emerald-700 font-medium"
                              : "text-slate-400"
                          }
                        >
                          {product.visibleInStorefront ? "Na vitrine" : "Oculto"}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-semibold text-blue-700">
                        {formatCurrency(product.salePrice)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal: Novo / Editar Produto */}
      <Modal
        open={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingProduct(null);
        }}
        title={editingProduct ? "Editar produto" : "Novo produto 3D"}
        subtitle={
          editingProduct
            ? "Atualize as informações, imagem, valores e visibilidade do produto"
            : "Adicione um item ao catálogo de produtos"
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nome do produto
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFormError("");
              }}
              placeholder="Ex.: Suporte Vertical para Notebook"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Descrição</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve descrição da peça, dimensões e aplicação..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Imagem do produto */}
          <div>
            <label htmlFor="product-available-colors" className="block text-xs font-medium text-foreground mb-1.5">
              Cores disponíveis (opcional)
            </label>
            <input
              id="product-available-colors"
              type="text"
              value={availableColors}
              onChange={(e) => setAvailableColors(e.target.value)}
              placeholder="Ex.: Preto, Branco, Azul"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">Imagem do produto</label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
              <div className="w-16 h-16 rounded-xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="Prévia do produto"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Box className="w-6 h-6 text-slate-400" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Cole o endereço da imagem ou envie um arquivo..."
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="min-h-[34px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5 text-blue-600" />
                    <span>Escolher imagem</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploading}
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                  </label>
                  {imageUrl && (
                    <Button
                      variant="migration"
                      size="migration"
                      type="button"
                      onClick={() => setImageUrl("")}
                      className="min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      Remover imagem
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {filterCategoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Situação</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Ativo">Ativo</option>
                <option value="Sob encomenda">Sob encomenda</option>
                <option value="Inativo">Inativo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Custo produção (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={productionCost}
                onChange={(e) => setProductionCost(e.target.value)}
                placeholder="25,00"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Preço de venda (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder="95,00"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Storefront visibility toggle */}
          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
            <input
              type="checkbox"
              checked={visibleInStorefront}
              onChange={(e) => setVisibleInStorefront(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <div>
              <span className="block text-sm font-medium text-slate-900">
                Exibir na vitrine pública do site
              </span>
              <span className="block text-xs text-slate-500 mt-0.5">
                Desmarque para manter o produto apenas no catálogo administrativo.
              </span>
            </div>
          </label>

          {formError && <p className="text-xs font-medium text-rose-600">{formError}</p>}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => {
                setFormModalOpen(false);
                setEditingProduct(null);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              variant="migration"
              size="migration"
              type="submit"
              disabled={uploading}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
            >
              {uploading?'Enviando foto…':editingProduct ? "Salvar alterações" : "Cadastrar produto"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Confirmação de exclusão / proteção de histórico de pedidos */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={linkedOrdersForDelete > 0 ? "Produto vinculado a pedidos" : "Excluir produto"}
        subtitle={
          linkedOrdersForDelete > 0
            ? "Preservação do histórico de pedidos"
            : "Confirme antes de remover este produto do catálogo"
        }
        maxWidthClass="sm:max-w-md"
      >
        {deleteTarget &&
          (linkedOrdersForDelete > 0 ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1.5 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{deleteTarget.name}</p>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    Este produto faz parte de{" "}
                    <strong className="font-semibold">
                      {linkedOrdersForDelete} {linkedOrdersForDelete === 1 ? "pedido" : "pedidos"}
                    </strong>{" "}
                    e não pode ser excluído definitivamente para não comprometer o histórico.
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {deleteTarget.visibleInStorefront
                      ? "Você pode desativá-lo da vitrine pública para que não apareça mais no site."
                      : "Este produto já está oculto da vitrine pública e permanece preservado no histórico."}
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Fechar
                </Button>
                {deleteTarget.visibleInStorefront && (
                  <Button
                    variant="migration"
                    size="migration"
                    type="button"
                    onClick={() => {
                      onToggleStorefrontVisibility(deleteTarget.id);
                      setDeleteTarget(null);
                    }}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <EyeOff className="w-4 h-4" />
                    <span>Desativar da vitrine</span>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-rose-50/70 border border-rose-200/80 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{deleteTarget.name}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Tem certeza que deseja excluir este produto definitivamente do catálogo?
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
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
                  onClick={() => {
                    onDeleteProduct(deleteTarget.id);
                    setDeleteTarget(null);
                  }}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Confirmar exclusão</span>
                </Button>
              </div>
            </div>
          ))}
      </Modal>

      {/* Modal: Categorias de produtos */}
      <CategoryManagerModal
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
        title="Categorias de produtos"
        subtitle="Crie, edite cores ou renomeie categorias para organizar o catálogo"
        placeholder="Nova categoria de produto..."
        categories={categories}
        onUpdateCategories={onUpdateCategories}
        allowRename
        {...optionalField("onRenameCategory", onRenameCategory)}
        usageCountByCategory={usageCountByCategory}
        usageItemLabel="produto(s)"
        {...optionalField("onSaveCelebrate", onSaveCelebrate)}
      />
    </div>
  );
}
