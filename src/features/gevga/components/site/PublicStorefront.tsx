import { useHydrated } from "@tanstack/react-router";
import { optionalField } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Box,
  Check,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { ProductItem, SiteTheme } from "../../types";
import { formatCurrency } from "../../utils/format";
import {
  addStorefrontOrderItem,
  buildWhatsAppLink,
  formatCartWhatsAppMessage,
  formatCustomQuoteWhatsAppMessage,
  formatSingleProductWhatsAppMessage,
  STOREFRONT_TEST_WHATSAPP,
  StorefrontOrderItem,
} from "../../utils/whatsapp";
import { ScrollReveal } from "./ScrollReveal";
import { SeasonalOrnament, ThemeArtwork } from "./ThemeArtwork";

interface PublicStorefrontProps {
  brandName: string;
  theme: SiteTheme;
  products: ProductItem[];
  viewportMode?: "desktop" | "mobile";
  isPreview?: boolean;
}

const PAYMENT_OPTIONS = ["Pix", "Cartão de crédito", "A combinar"];

export function PublicStorefront({
  brandName,
  theme,
  products,
  viewportMode = "desktop",
  isPreview = false,
}: PublicStorefrontProps) {
  const hydrated = useHydrated();
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [bagItems, setBagItems] = useState<StorefrontOrderItem[]>([]);
  const [bagOpen, setBagOpen] = useState<boolean>(false);
  const [detailProduct, setDetailProduct] = useState<ProductItem | null>(null);
  const [detailQty, setDetailQty] = useState<number>(1);
  const [detailColor, setDetailColor] = useState<string>("");
  const [detailNote, setDetailNote] = useState<string>("");
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  // Customer checkout fields inside WhatsApp Bag Drawer
  const [customerName, setCustomerName] = useState<string>("");
  const [customerCity, setCustomerCity] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("Pix");
  const [generalNotes, setGeneralNotes] = useState<string>("");
  const [previewSentNotice, setPreviewSentNotice] = useState<boolean>(false);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [bagPulseKey, setBagPulseKey] = useState<number>(0);

  useEffect(() => {
    if (isPreview || typeof window === "undefined") return;
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / maxScroll)));
    };
    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isPreview]);

  const visibleProducts = useMemo(() => products.filter((p) => p.visibleInStorefront), [products]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(visibleProducts.map((p) => p.category)));
    return ["Todos", ...unique];
  }, [visibleProducts]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return visibleProducts.filter((product) => {
      const matchesCat =
        selectedCategory === "Todos" ||
        !categories.includes(selectedCategory) ||
        product.category === selectedCategory;
      if (!matchesCat) return false;
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query)
      );
    });
  }, [visibleProducts, selectedCategory, categories, searchQuery]);

  const totalBagQuantity = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.quantity, 0),
    [bagItems],
  );

  const totalBagValue = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.product.salePrice * item.quantity, 0),
    [bagItems],
  );

  const isMobilePreview = viewportMode === "mobile";
  const p = theme.palette;
  const btnShape = theme.buttonShape;
  const cardShape = btnShape === "rounded-md" ? "rounded-lg" : "rounded-2xl";
  const storeName = brandName.trim() || "GEVGA 3D";
  const rawPromo = theme.promoHighlight?.trim() || "";
  const promoText =
    rawPromo === "Impressão 3D sob encomenda · Acabamento técnico e envio para todo o Brasil"
      ? ""
      : rawPromo;
  const heroStagger = (idx: number) => (isPreview ? "" : `sf-hero-stagger-${idx}`);

  const whatsappCartUrl = useMemo(() => {
    if (bagItems.length === 0) {
      return buildWhatsAppLink(formatCustomQuoteWhatsAppMessage(storeName));
    }
    return buildWhatsAppLink(
      formatCartWhatsAppMessage({
        brandName: storeName,
        items: bagItems,
        customerName,
        customerCity,
        paymentMethod,
        generalNotes,
      }),
    );
  }, [bagItems, storeName, customerName, customerCity, paymentMethod, generalNotes]);

  const customQuoteWhatsappUrl = useMemo(
    () => buildWhatsAppLink(formatCustomQuoteWhatsAppMessage(storeName)),
    [storeName],
  );

  const handleAddToBag = (
    product: ProductItem,
    quantity: number = 1,
    note?: string,
    openDrawerAfter: boolean = false,
    color?: string,
  ) => {
    if (product.availableColors?.length && !product.availableColors.includes(color || "")) {
      openProductModal(product);
      return;
    }
    setBagItems(prev => addStorefrontOrderItem(prev, {
      product, quantity,
      ...optionalField("note", note?.trim() || undefined),
      ...optionalField("color", color || undefined),
    }));

    setBagPulseKey((k) => k + 1);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1400);

    if (openDrawerAfter) {
      setBagOpen(true);
    }
  };

  const handleUpdateBagQuantity = (index: number, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item, i) => (i === index ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveBagItem = (index: number) => {
    setBagItems((prev) => prev.filter((_, i) => i !== index));
  };

  const openProductModal = (product: ProductItem) => {
    setDetailProduct(product);
    setDetailQty(1);
    setDetailNote("");
    setDetailColor("");
  };

  const handlePreviewAwareWhatsAppClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isPreview) {
      e.preventDefault();
      setPreviewSentNotice(true);
      window.setTimeout(() => setPreviewSentNotice(false), 3000);
    }
  };

  return (
    <div
      className={`storefront-root ${isPreview ? "min-h-full" : "min-h-screen"} flex flex-col transition-colors duration-200`}
      style={
        {
          backgroundColor: p.pageBg,
          color: p.textPrimary,
          "--sf-primary": p.primary,
          "--sf-accent": p.accent,
          "--sf-border": p.border,
          "--sf-surface": p.surfaceBg,
          "--sf-hero-bg": p.heroBg,
        } as React.CSSProperties
      }
    >
      {/* 1. Slim Seasonal Announcement Bar (only when seasonal/custom highlight exists) */}
      {promoText && (
        <div
          className="px-4 py-2 text-center text-xs font-medium flex items-center justify-center gap-2"
          style={{
            backgroundColor: p.promoBg,
            color: p.promoText,
            minHeight: "36px",
          }}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{promoText}</span>
        </div>
      )}

      {/* 2. Storefront Header (Strictly 3 Zones: Brand — Nav Links — Bag Primary Action) */}
      <header
        className={`sticky top-0 z-30 px-4 ${isMobilePreview ? "" : "sm:px-8"} h-16 border-b backdrop-blur-md transition-shadow duration-200`}
        style={{
          backgroundColor: p.isDark ? "rgba(20, 20, 24, 0.9)" : "rgba(255, 255, 255, 0.9)",
          borderColor: p.border,
          boxShadow: scrollProgress > 0.01 ? "0 8px 24px -14px rgba(15, 23, 42, 0.16)" : "none",
        }}
      >
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#vitrine-topo"
            onClick={(e) => {
              if (isPreview) e.preventDefault();
            }}
            className="group/brand flex items-center gap-2.5 min-w-0 shrink-0"
          >
            <div
              className={`w-8 h-8 ${btnShape} flex items-center justify-center shrink-0 shadow-xs transition-transform duration-200 group-hover/brand:scale-105`}
              style={
                {
                  backgroundColor: p.primary,
                  color: p.primaryText,
                  "--icon-cutout": p.primary,
                } as React.CSSProperties
              }
            >
              <Box className="w-4 h-4" />
            </div>
            <span
              className="font-display font-bold text-base sm:text-lg tracking-tight whitespace-nowrap"
              style={{ color: p.textPrimary }}
            >
              {storeName}
            </span>
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          {!isMobilePreview && (
            <nav
              aria-label="Navegação da loja"
              className="hidden md:flex items-center gap-7 text-sm font-medium"
              style={{ color: p.textMuted }}
            >
              <a
                href="#vitrine-catalogo"
                onClick={(e) => {
                  if (isPreview) e.preventDefault();
                }}
                className="storefront-nav-link transition-colors hover:opacity-100 whitespace-nowrap shrink-0"
              >
                Catálogo
              </a>
              <a
                href="#vitrine-como-funciona"
                onClick={(e) => {
                  if (isPreview) e.preventDefault();
                }}
                className="storefront-nav-link transition-colors hover:opacity-100 whitespace-nowrap shrink-0"
              >
                Como pedir
              </a>
              <a
                href={customQuoteWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handlePreviewAwareWhatsAppClick}
                className="storefront-nav-link transition-colors hover:opacity-100 whitespace-nowrap shrink-0"
              >
                Sob medida
              </a>
            </nav>
          )}

          {/* Zone 3: Single Primary Action (Bag Drawer Trigger) */}
          <div className="flex items-center shrink-0">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => setBagOpen(true)}
              className={`storefront-btn-primary min-h-[40px] px-4 py-2 ${btnShape} text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer`}
              style={{
                backgroundColor: p.primary,
                color: p.primaryText,
              }}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>Pedido</span>
              <span
                key={bagPulseKey}
                className={`font-mono tabular-nums text-xs px-1.5 py-0.5 rounded-md ${
                  bagPulseKey > 0 ? "sf-bag-pop" : ""
                }`}
                style={{
                  backgroundColor: p.isDark ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.22)",
                }}
              >
                {totalBagQuantity}
              </span>
            </Button>
          </div>
        </div>

        {/* Scroll progress hairline indicator */}
        {!isPreview && (
          <div
            aria-hidden="true"
            className="absolute left-0 right-0 bottom-0 h-[2px] origin-left pointer-events-none"
            style={{
              backgroundColor: p.primary,
              transform: `scaleX(${scrollProgress})`,
              opacity: scrollProgress > 0.01 ? 1 : 0,
              transition: "opacity 200ms ease",
            }}
          />
        )}
      </header>

      {/* 3. Main Storefront Content */}
      <main
        id="vitrine-topo"
        className={`flex-1 w-full mx-auto ${
          isMobilePreview
            ? "px-4 py-5 space-y-8"
            : "max-w-6xl px-4 sm:px-8 py-8 sm:py-12 space-y-14"
        }`}
      >
        {/* SECTION 1 — HERO SPLIT SHOWCASE */}
        <section
          className={`group/hero relative ${cardShape} overflow-hidden border storefront-hero-surface`}
          style={{
            backgroundColor: p.heroBg,
            borderColor: p.border,
          }}
        >
          {/* Subtle atmospheric illumination inside hero */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full opacity-25 blur-3xl"
            style={{ backgroundColor: p.primary }}
          />

          <div
            className={`relative grid ${
              isMobilePreview ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-12"
            } items-stretch`}
          >
            <div
              className={`${
                isMobilePreview
                  ? "p-5 space-y-4"
                  : "lg:col-span-6 p-7 sm:p-11 flex flex-col justify-center space-y-6"
              }`}
            >
              <div className={`flex items-center gap-2 ${heroStagger(1)}`}>
                <SeasonalOrnament motif={theme.decorativeMotif} color={p.accent} />
                <span className="text-xs font-semibold tracking-wide" style={{ color: p.accent }}>
                  {theme.heroEyebrow}
                </span>
              </div>

              <div className="space-y-3">
                <h1
                  className={`${heroStagger(2)} ${
                    isMobilePreview ? "text-2xl" : "text-3xl sm:text-4xl lg:text-[42px]"
                  } font-bold tracking-tight leading-[1.12]`}
                  style={{ color: p.heroText, textWrap: "balance" }}
                >
                  {theme.heroTitle}
                </h1>
                <p
                  className={`${heroStagger(3)} text-sm sm:text-base leading-relaxed max-w-xl`}
                  style={{ color: p.heroMuted }}
                >
                  {theme.heroSubtitle}
                </p>
              </div>

              <div className={`${heroStagger(4)} pt-1 flex flex-wrap items-center gap-3`}>
                <a
                  href="#vitrine-catalogo"
                  onClick={(e) => {
                    if (isPreview) e.preventDefault();
                  }}
                  className={`group/cta storefront-btn-primary min-h-[46px] px-5 py-2.5 ${btnShape} text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0`}
                  style={{
                    backgroundColor: p.primary,
                    color: p.primaryText,
                  }}
                >
                  <span>{theme.heroCtaLabel}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/cta:translate-x-1" />
                </a>

                <a
                  href={customQuoteWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handlePreviewAwareWhatsAppClick}
                  className={`storefront-btn-secondary min-h-[46px] px-4 py-2.5 ${btnShape} text-sm font-medium inline-flex items-center gap-2 border whitespace-nowrap shrink-0`}
                  style={{
                    borderColor: p.border,
                    color: p.heroText,
                    backgroundColor: "transparent",
                  }}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Pedir no WhatsApp</span>
                </a>
              </div>

              {/* Clean Unboxed Proof Strip */}
              <div
                className={`${heroStagger(5)} pt-4 border-t text-xs`}
                style={{
                  borderColor: p.isDark ? "rgba(255,255,255,0.1)" : "rgba(15,23,42,0.08)",
                  color: p.heroMuted,
                }}
              >
                <span>Acabamento premium · Produção sob encomenda · Envio direto no WhatsApp</span>
              </div>
            </div>

            <div
              className={`${isPreview ? "" : "sf-hero-media-in"} overflow-hidden ${
                isMobilePreview ? "h-52" : "lg:col-span-6 min-h-[280px] lg:min-h-[440px]"
              }`}
            >
              <ThemeArtwork theme={theme} className="w-full h-full" />
            </div>
          </div>
        </section>

        {/* SECTION 2 — FEATURED PRODUCTS CATALOG */}
        <section id="vitrine-catalogo" className="space-y-6 scroll-mt-20">
          <ScrollReveal immediate={isPreview}>
            <div className="flex flex-col gap-4">
              <div
                className={`flex ${
                  isMobilePreview
                    ? "flex-col gap-3"
                    : "flex-col md:flex-row md:items-end justify-between gap-4"
                }`}
              >
                <div className="space-y-1">
                  <h2
                    className={`${
                      isMobilePreview ? "text-xl" : "text-2xl sm:text-3xl"
                    } font-bold tracking-tight`}
                    style={{ color: p.textPrimary }}
                  >
                    Catálogo em destaque
                  </h2>
                  <p className="text-sm leading-relaxed" style={{ color: p.textMuted }}>
                    Escolha suas peças ou monte um pedido completo para enviar direto no WhatsApp
                  </p>
                </div>

                {/* Search bar */}
                <div
                  className={`relative ${isMobilePreview ? "w-full" : "w-full md:w-76 shrink-0"}`}
                >
                  <Search
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: p.textMuted }}
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar peça ou categoria..."
                    aria-label="Buscar peça no catálogo"
                    className={`storefront-input w-full min-h-[42px] pl-10 ${
                      searchQuery ? "pr-9" : "pr-3.5"
                    } py-2 ${btnShape} border text-sm focus:outline-none transition-shadow duration-150`}
                    style={{
                      backgroundColor: p.surfaceBg,
                      borderColor: p.border,
                      color: p.textPrimary,
                    }}
                  />
                  {searchQuery && (
                    <Button
                      variant="migration"
                      size="migration"
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Limpar busca"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
                      style={{ color: p.textMuted }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Category filter bar */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <Button
                      variant="migration"
                      size="migration"
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`min-h-[38px] px-3.5 py-1.5 ${btnShape} text-xs font-medium border transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer`}
                      style={{
                        backgroundColor: active ? p.primary : p.surfaceBg,
                        color: active ? p.primaryText : p.textMuted,
                        borderColor: active ? p.primary : p.border,
                        boxShadow: active
                          ? "0 4px 12px -4px color-mix(in srgb, var(--sf-primary, #2563eb) 42%, transparent)"
                          : "none",
                      }}
                    >
                      {cat}
                    </Button>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>

          {filteredProducts.length === 0 ? (
            <div
              className={`${btnShape} border p-10 text-center space-y-3`}
              style={{
                backgroundColor: p.surfaceBg,
                borderColor: p.border,
              }}
            >
              <p className="text-sm font-medium" style={{ color: p.textPrimary }}>
                Nenhuma peça encontrada para "{searchQuery || selectedCategory}".
              </p>
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => {
                  setSelectedCategory("Todos");
                  setSearchQuery("");
                }}
                className={`min-h-[40px] px-4 py-2 ${btnShape} text-xs font-semibold cursor-pointer`}
                style={{
                  backgroundColor: p.primary,
                  color: p.primaryText,
                }}
              >
                Ver todo o catálogo
              </Button>
            </div>
          ) : (
            <div
              className={`grid ${
                isMobilePreview
                  ? "grid-cols-1 gap-5"
                  : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
              }`}
            >
              {filteredProducts.map((product, index) => {
                const isJustAdded = justAddedId === product.id;
                const directWhatsAppUrl = buildWhatsAppLink(
                  formatSingleProductWhatsAppMessage(storeName, product, 1),
                );

                return (
                  <ScrollReveal
                    key={product.id}
                    immediate={isPreview}
                    delayMs={(index % 3) * 85}
                    direction="scale"
                    className="h-full"
                  >
                    <article
                      className={`group storefront-card h-full ${cardShape} border overflow-hidden flex flex-col`}
                      style={{
                        backgroundColor: p.surfaceBg,
                        borderColor: p.border,
                      }}
                    >
                      {/* Product Photography */}
                      <Button
                        variant="migration"
                        size="migration"
                        type="button"
                        onClick={() => openProductModal(product)}
                        className="relative aspect-[4/3] w-full overflow-hidden border-b block text-left cursor-pointer"
                        style={{
                          backgroundColor: p.surfaceMutedBg,
                          borderColor: p.border,
                        }}
                      >
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4">
                            <Box className="w-8 h-8" style={{ color: p.textMuted }} />
                            <span
                              className="text-xs font-medium text-center"
                              style={{ color: p.textMuted }}
                            >
                              {product.name}
                            </span>
                          </div>
                        )}

                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between px-4 pb-3"
                        >
                          <span className="text-xs font-semibold text-white inline-flex items-center gap-1.5 translate-y-2 group-hover:translate-y-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]">
                            <span>Ver detalhes</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </Button>

                      {/* Content */}
                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          {/* Clean Unboxed Metadata */}
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-semibold" style={{ color: p.accent }}>
                              {product.category}
                            </span>
                            <span aria-hidden="true" style={{ color: p.textMuted }}>
                              ·
                            </span>
                            <span style={{ color: p.textMuted }}>{product.status}</span>
                          </div>

                          <Button
                            variant="migration"
                            size="migration"
                            type="button"
                            onClick={() => openProductModal(product)}
                            className="text-left block w-full cursor-pointer"
                          >
                            <h3
                              className="text-base font-semibold leading-snug group-hover:underline underline-offset-2"
                              style={{ color: p.textPrimary }}
                            >
                              {product.name}
                            </h3>
                          </Button>

                          <p
                            className="text-xs sm:text-sm leading-relaxed line-clamp-2"
                            style={{ color: p.textMuted }}
                          >
                            {product.description}
                          </p>
                          {!!product.availableColors?.length && (
                            <p className="text-xs break-words">
                              Cores disponíveis: {product.availableColors.join(", ")}
                            </p>
                          )}
                        </div>

                        <div
                          className="pt-4 border-t flex items-center justify-between gap-2.5"
                          style={{ borderColor: p.border }}
                        >
                          <div className="min-w-0">
                            <span
                              className="text-lg font-bold tabular-nums block leading-tight"
                              style={{ color: p.textPrimary }}
                            >
                              {formatCurrency(product.salePrice)}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              disabled={!hydrated}
                              onClick={() => handleAddToBag(product, 1)}
                              title="Adicionar ao pedido"
                              className={`storefront-btn-secondary min-h-[44px] sm:min-h-[40px] px-3 py-2 ${btnShape} border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                                isJustAdded ? "sf-bag-pop" : ""
                              }`}
                              style={{
                                backgroundColor: isJustAdded ? p.primary : p.surfaceMutedBg,
                                color: isJustAdded ? p.primaryText : p.textPrimary,
                                borderColor: isJustAdded ? p.primary : p.border,
                              }}
                            >
                              {isJustAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Na sacola</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Adicionar</span>
                                </>
                              )}
                            </Button>

                            <a
                              href={product.availableColors?.length ? "#vitrine-catalogo" : directWhatsAppUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(event) => {
                                if (product.availableColors?.length) {
                                  event.preventDefault();
                                  openProductModal(product);
                                } else {
                                  handlePreviewAwareWhatsAppClick(event);
                                }
                              }}
                              className={`storefront-btn-primary min-h-[44px] sm:min-h-[40px] px-3.5 py-2 ${btnShape} text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap`}
                              style={{
                                backgroundColor: p.primary,
                                color: p.primaryText,
                              }}
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Pedir</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </article>
                  </ScrollReveal>
                );
              })}
            </div>
          )}
        </section>

        {/* SECTION 3 — CRAFTSMANSHIP & HOW WHATSAPP ORDERING WORKS */}
        <ScrollReveal immediate={isPreview}>
          <section
            id="vitrine-como-funciona"
            className={`relative overflow-hidden ${cardShape} border p-6 ${isMobilePreview ? "" : "sm:p-10"} space-y-8 scroll-mt-20 storefront-hero-surface`}
            style={{
              backgroundColor: p.surfaceMutedBg,
              borderColor: p.border,
            }}
          >
            <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2">
                  <SeasonalOrnament motif={theme.decorativeMotif} color={p.primary} />
                  <h2
                    className="text-xl sm:text-2xl font-bold tracking-tight"
                    style={{ color: p.textPrimary }}
                  >
                    {theme.highlightTitle}
                  </h2>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: p.textMuted }}>
                  {theme.highlightDescription}
                </p>
              </div>

              <a
                href={customQuoteWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handlePreviewAwareWhatsAppClick}
                className={`storefront-btn-primary min-h-[44px] px-5 py-2.5 ${btnShape} text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0`}
                style={{
                  backgroundColor: p.primary,
                  color: p.primaryText,
                }}
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Solicitar orçamento no WhatsApp</span>
              </a>
            </div>

            <div
              className={`pt-7 border-t grid ${
                isMobilePreview ? "grid-cols-1 gap-6" : "grid-cols-1 md:grid-cols-3 gap-8"
              }`}
              style={{ borderColor: p.border }}
            >
              <ScrollReveal immediate={isPreview} delayMs={60}>
                <div className="group/step space-y-2 transition-transform duration-200 hover:-translate-y-0.5">
                  <p
                    className="text-xs font-mono tabular-nums font-semibold"
                    style={{ color: p.accent }}
                  >
                    01. Escolha ou personalize
                  </p>
                  <h3 className="text-sm font-semibold" style={{ color: p.textPrimary }}>
                    Selecione no catálogo ou envie sua ideia
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: p.textMuted }}>
                    Adicione as peças ao pedido ou clique em pedir direto. Também imprimimos
                    projetos e peças sob medida.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal immediate={isPreview} delayMs={150}>
                <div className="group/step space-y-2 transition-transform duration-200 hover:-translate-y-0.5">
                  <p
                    className="text-xs font-mono tabular-nums font-semibold"
                    style={{ color: p.accent }}
                  >
                    02. Envio direto para o WhatsApp
                  </p>
                  <h3 className="text-sm font-semibold" style={{ color: p.textPrimary }}>
                    Resumo completo em um clique
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: p.textMuted }}>
                    Seu pedido já chega formatado com produtos, quantidades e valor estimado para
                    combinarmos cores, pagamento e entrega rapidamente.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal immediate={isPreview} delayMs={240}>
                <div className="group/step space-y-2 transition-transform duration-200 hover:-translate-y-0.5">
                  <p
                    className="text-xs font-mono tabular-nums font-semibold"
                    style={{ color: p.accent }}
                  >
                    03. Produção e envio ágil
                  </p>
                  <h3 className="text-sm font-semibold" style={{ color: p.textPrimary }}>
                    Inspeção técnica e entrega segura
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: p.textMuted }}>
                    Cada peça passa por acabamento e revisão antes do despacho ou retirada,
                    garantindo encaixe perfeito e durabilidade.
                  </p>
                </div>
              </ScrollReveal>
            </div>
          </section>
        </ScrollReveal>
      </main>

      {/* Mobile Sticky Bag Bar (shown only when bag has items, strictly <= 56px) */}
      {totalBagQuantity > 0 && !bagOpen && !detailProduct && (
        <div
          className="sf-slide-up md:hidden sticky bottom-0 z-30 border-t px-4 py-2.5"
          style={{
            backgroundColor: p.surfaceBg,
            borderColor: p.border,
          }}
        >
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => setBagOpen(true)}
            className={`storefront-btn-primary w-full min-h-[44px] px-4 py-2 ${btnShape} text-sm font-semibold flex items-center justify-between gap-3 cursor-pointer`}
            style={{
              backgroundColor: p.primary,
              color: p.primaryText,
            }}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              <span>
                Ver pedido ({totalBagQuantity} {totalBagQuantity === 1 ? "item" : "itens"})
              </span>
            </span>
            <span className="font-mono tabular-nums">{formatCurrency(totalBagValue)}</span>
          </Button>
        </div>
      )}

      {/* 4. Storefront Footer */}
      <footer
        className={`px-4 ${isMobilePreview ? "" : "sm:px-8"} py-8 border-t`}
        style={{
          backgroundColor: p.footerBg,
          borderColor: p.border,
          color: p.footerText,
        }}
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <div>
              <span className="font-semibold">{storeName}</span>
              <span className="mx-2 opacity-50">·</span>
              <span>Impressão 3D sob encomenda</span>
            </div>
            <p className="opacity-80 tabular-nums">
              WhatsApp de pedidos: {STOREFRONT_TEST_WHATSAPP.display}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="#vitrine-catalogo"
              onClick={(e) => {
                if (isPreview) e.preventDefault();
              }}
              className="hover:underline underline-offset-4 opacity-90 hover:opacity-100"
            >
              Catálogo
            </a>

            <a
              href="#vitrine-como-funciona"
              onClick={(e) => {
                if (isPreview) e.preventDefault();
              }}
              className="hover:underline underline-offset-4 opacity-90 hover:opacity-100"
            >
              Como pedir
            </a>

            <a
              href={customQuoteWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handlePreviewAwareWhatsAppClick}
              className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:opacity-80"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Falar no WhatsApp</span>
            </a>

            {isPreview && (
              <span className="opacity-80">
                Pré-visualização visual — preços e catálogo inalterados
              </span>
            )}
          </div>
        </div>
      </footer>

      {/* PRODUCT DETAIL MODAL (Quantity, Custom Color/Notes & 1-Click WhatsApp Order) */}
      {detailProduct && (
        <div
          className="sf-fade-in fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setDetailProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={detailProduct.name}
            onClick={(e) => e.stopPropagation()}
            className="sf-modal-up w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl border overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
            style={{
              backgroundColor: p.surfaceBg,
              borderColor: p.border,
              color: p.textPrimary,
            }}
          >
            <div
              className="relative aspect-[16/9] w-full overflow-hidden border-b shrink-0"
              style={{
                backgroundColor: p.surfaceMutedBg,
                borderColor: p.border,
              }}
            >
              {detailProduct.imageUrl ? (
                <img
                  src={detailProduct.imageUrl}
                  alt={detailProduct.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Box className="w-10 h-10" style={{ color: p.textMuted }} />
                </div>
              )}

              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setDetailProduct(null)}
                aria-label="Fechar detalhes do produto"
                className="absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center shadow-md cursor-pointer"
                style={{
                  backgroundColor: p.surfaceBg,
                  color: p.textPrimary,
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold" style={{ color: p.accent }}>
                    {detailProduct.category}
                  </span>
                  <span aria-hidden="true" style={{ color: p.textMuted }}>
                    ·
                  </span>
                  <span style={{ color: p.textMuted }}>{detailProduct.status}</span>
                </div>

                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-lg sm:text-xl font-bold leading-snug">
                    {detailProduct.name}
                  </h3>
                  <span className="text-xl font-bold tabular-nums shrink-0">
                    {formatCurrency(detailProduct.salePrice * detailQty)}
                  </span>
                </div>

                <p className="text-sm leading-relaxed" style={{ color: p.textMuted }}>
                  {detailProduct.description}
                </p>
                {!!detailProduct.availableColors?.length && (
                  <p className="text-sm break-words">
                    Cores disponíveis: {detailProduct.availableColors.join(", ")}
                  </p>
                )}
              </div>

              {!!detailProduct.availableColors?.length && (
                <div>
                  <label htmlFor="order-product-color" className="block text-xs font-medium mb-1.5" style={{ color: p.textMuted }}>
                    Cor do produto
                  </label>
                  <select id="order-product-color" value={detailColor} onChange={event => setDetailColor(event.target.value)}
                    className={`w-full min-h-[44px] px-3.5 py-2 ${btnShape} border text-sm`}
                    style={{ backgroundColor: p.surfaceBg, borderColor: p.border, color: p.textPrimary }}>
                    <option value="">Selecione uma cor</option>
                    {detailProduct.availableColors.map(color => <option key={color} value={color}>{color}</option>)}
                  </select>
                  {!detailColor && <p className="text-xs mt-1.5" style={{ color: p.textMuted }}>Escolha a cor para continuar seu pedido.</p>}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: p.textMuted }}
                  >
                    Quantidade
                  </label>
                  <div
                    className={`flex items-center justify-between border ${btnShape} min-h-[44px] px-2`}
                    style={{
                      borderColor: p.border,
                      backgroundColor: p.surfaceMutedBg,
                    }}
                  >
                    <Button
                      variant="migration"
                      size="migration"
                      type="button"
                      onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      aria-label="Diminuir quantidade"
                      className="w-8 h-8 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </Button>
                    <span className="font-mono tabular-nums text-sm font-semibold">
                      {detailQty}
                    </span>
                    <Button
                      variant="migration"
                      size="migration"
                      type="button"
                      onClick={() => setDetailQty((q) => q + 1)}
                      aria-label="Aumentar quantidade"
                      className="w-8 h-8 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="order-product-note"
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: p.textMuted }}
                  >
                    Observação (opcional)
                  </label>
                  <input
                    type="text"
                    id="order-product-note"
                    value={detailNote}
                    onChange={(e) => setDetailNote(e.target.value)}
                    placeholder="Ex.: Encaixe 20mm..."
                    className={`w-full min-h-[44px] px-3.5 py-2 ${btnShape} border text-sm focus:outline-none`}
                    style={{
                      backgroundColor: p.surfaceBg,
                      borderColor: p.border,
                      color: p.textPrimary,
                    }}
                  />
                </div>
              </div>

              {previewSentNotice && (
                <p className="text-xs font-medium" style={{ color: p.accent }}>
                  Na vitrine publicada, este botão abre o WhatsApp com o pedido pronto para envio.
                </p>
              )}

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <Button
                  variant="migration"
                  size="migration"
                  type="button"
                  disabled={!!detailProduct.availableColors?.length && !detailColor}
                  onClick={() => {
                    handleAddToBag(detailProduct, detailQty, detailNote, true, detailColor);
                    setDetailProduct(null);
                  }}
                  className={`min-h-[46px] flex-1 px-4 py-2.5 ${btnShape} border text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer`}
                  style={{
                    borderColor: p.border,
                    backgroundColor: p.surfaceMutedBg,
                    color: p.textPrimary,
                  }}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Adicionar ao pedido</span>
                </Button>

                <a
                  href={detailProduct.availableColors?.length && !detailColor ? undefined : buildWhatsAppLink(
                    formatSingleProductWhatsAppMessage(
                      storeName,
                      detailProduct,
                      detailQty,
                      detailNote,
                      detailColor || undefined,
                    ),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  role="link"
                  tabIndex={detailProduct.availableColors?.length && !detailColor ? -1 : 0}
                  aria-disabled={!!detailProduct.availableColors?.length && !detailColor}
                  onClick={event => {
                    if (detailProduct.availableColors?.length && !detailColor) {
                      event.preventDefault();
                      return;
                    }
                    handlePreviewAwareWhatsAppClick(event);
                  }}
                  className={`storefront-btn-primary min-h-[46px] flex-1 px-4 py-2.5 ${btnShape} text-sm font-semibold inline-flex items-center justify-center gap-2`}
                  style={{
                    backgroundColor: p.primary,
                    color: p.primaryText,
                  }}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Pedir no WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WHATSAPP ORDER BAG SLIDE-OVER DRAWER */}
      {bagOpen && (
        <div
          className="sf-fade-in fixed inset-0 z-[60] flex justify-end bg-slate-950/55 backdrop-blur-xs"
          onClick={() => setBagOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Seu pedido para WhatsApp"
            onClick={(e) => e.stopPropagation()}
            className="sf-drawer-in w-full max-w-md h-full border-l flex flex-col shadow-2xl"
            style={{
              backgroundColor: p.surfaceBg,
              borderColor: p.border,
              color: p.textPrimary,
            }}
          >
            {/* Drawer Header */}
            <div
              className="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
              style={{ borderColor: p.border }}
            >
              <div>
                <h2 className="text-base font-bold">Seu pedido</h2>
                <p className="text-xs mt-0.5" style={{ color: p.textMuted }}>
                  Finalização rápida direto pelo WhatsApp
                </p>
              </div>
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Fechar sacola de pedido"
                className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: p.surfaceMutedBg,
                  color: p.textPrimary,
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {bagItems.length === 0 ? (
                <div className="py-10 text-center space-y-4">
                  <div
                    className={`w-12 h-12 ${btnShape} mx-auto flex items-center justify-center`}
                    style={{
                      backgroundColor: p.surfaceMutedBg,
                      color: p.textMuted,
                    }}
                  >
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">Seu pedido ainda está vazio</p>
                    <p className="text-xs leading-relaxed" style={{ color: p.textMuted }}>
                      Adicione peças do catálogo ou chame no WhatsApp para um orçamento
                      personalizado.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 pt-2">
                    <Button
                      variant="migration"
                      size="migration"
                      type="button"
                      onClick={() => setBagOpen(false)}
                      className={`min-h-[42px] px-4 py-2 ${btnShape} border text-xs font-semibold cursor-pointer`}
                      style={{
                        borderColor: p.border,
                        color: p.textPrimary,
                      }}
                    >
                      Explorar catálogo
                    </Button>
                    <a
                      href={customQuoteWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handlePreviewAwareWhatsAppClick}
                      className={`min-h-[42px] px-4 py-2 ${btnShape} text-xs font-semibold inline-flex items-center justify-center gap-2`}
                      style={{
                        backgroundColor: p.primary,
                        color: p.primaryText,
                      }}
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Orçamento sob medida no WhatsApp</span>
                    </a>
                  </div>
                </div>
              ) : (
                <>
                  {/* Itemized List */}
                  <div className="divide-y" style={{ borderColor: p.border }}>
                    {bagItems.map((item, idx) => (
                      <div
                        key={`${item.product.id}-${idx}`}
                        className="py-3.5 first:pt-0 flex items-start gap-3"
                        style={{ borderColor: p.border }}
                      >
                        <div
                          className={`w-16 h-14 ${btnShape} overflow-hidden border shrink-0`}
                          style={{
                            backgroundColor: p.surfaceMutedBg,
                            borderColor: p.border,
                          }}
                        >
                          {item.product.imageUrl ? (
                            <img
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Box className="w-4 h-4" style={{ color: p.textMuted }} />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold leading-snug">
                              {item.product.name}
                            </p>
                            <Button
                              variant="migration"
                              size="migration"
                              type="button"
                              onClick={() => handleRemoveBagItem(idx)}
                              aria-label={`Remover ${item.product.name}`}
                              className="p-1 opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>

                          {item.color && <p className="text-xs leading-snug" style={{ color: p.textMuted }}>Cor: {item.color}</p>}
                          {item.note && (
                            <p className="text-xs leading-snug" style={{ color: p.textMuted }}>
                              Obs.: {item.note}
                            </p>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <div
                              className="inline-flex items-center border rounded-lg"
                              style={{ borderColor: p.border }}
                            >
                              <Button
                                variant="migration"
                                size="migration"
                                type="button"
                                onClick={() => handleUpdateBagQuantity(idx, -1)}
                                aria-label="Diminuir quantidade"
                                className="w-7 h-7 flex items-center justify-center cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </Button>
                              <span className="px-2 text-xs font-mono tabular-nums font-semibold">
                                {item.quantity}
                              </span>
                              <Button
                                variant="migration"
                                size="migration"
                                type="button"
                                onClick={() => handleUpdateBagQuantity(idx, 1)}
                                aria-label="Aumentar quantidade"
                                className="w-7 h-7 flex items-center justify-center cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </Button>
                            </div>

                            <span className="text-sm font-mono tabular-nums font-bold">
                              {formatCurrency(item.product.salePrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Customer Info for WhatsApp Message */}
                  <div className="pt-4 border-t space-y-3" style={{ borderColor: p.border }}>
                    <p className="text-xs font-semibold">Dados para agilizar seu atendimento</p>

                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Seu nome (opcional)"
                        className={`w-full min-h-[42px] px-3.5 py-2 ${btnShape} border text-sm focus:outline-none`}
                        style={{
                          backgroundColor: p.surfaceBg,
                          borderColor: p.border,
                          color: p.textPrimary,
                        }}
                      />

                      <input
                        type="text"
                        value={customerCity}
                        onChange={(e) => setCustomerCity(e.target.value)}
                        placeholder="Cidade / Bairro para envio ou retirada"
                        className={`w-full min-h-[42px] px-3.5 py-2 ${btnShape} border text-sm focus:outline-none`}
                        style={{
                          backgroundColor: p.surfaceBg,
                          borderColor: p.border,
                          color: p.textPrimary,
                        }}
                      />

                      <div className="flex flex-wrap gap-1.5">
                        {PAYMENT_OPTIONS.map((opt) => {
                          const active = paymentMethod === opt;
                          return (
                            <Button
                              variant="migration"
                              size="migration"
                              key={opt}
                              type="button"
                              onClick={() => setPaymentMethod(opt)}
                              className={`min-h-[36px] px-3 py-1 ${btnShape} border text-xs font-medium transition-colors cursor-pointer`}
                              style={{
                                backgroundColor: active ? p.primary : p.surfaceMutedBg,
                                color: active ? p.primaryText : p.textMuted,
                                borderColor: active ? p.primary : p.border,
                              }}
                            >
                              {opt}
                            </Button>
                          );
                        })}
                      </div>

                      <textarea
                        rows={2}
                        value={generalNotes}
                        onChange={(e) => setGeneralNotes(e.target.value)}
                        placeholder="Preferência de cor ou prazo..."
                        className={`w-full px-3.5 py-2 ${btnShape} border text-sm focus:outline-none resize-none`}
                        style={{
                          backgroundColor: p.surfaceBg,
                          borderColor: p.border,
                          color: p.textPrimary,
                        }}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Drawer Footer */}
            {bagItems.length > 0 && (
              <div
                className="p-5 border-t space-y-3 shrink-0"
                style={{
                  borderColor: p.border,
                  backgroundColor: p.surfaceMutedBg,
                }}
              >
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: p.textMuted }}>
                    Total estimado ({totalBagQuantity} {totalBagQuantity === 1 ? "peça" : "peças"})
                  </span>
                  <span className="text-lg font-mono tabular-nums font-bold">
                    {formatCurrency(totalBagValue)}
                  </span>
                </div>

                {previewSentNotice && (
                  <p className="text-xs font-medium" style={{ color: p.accent }}>
                    Na vitrine publicada, este botão envia o pedido formatado para o WhatsApp.
                  </p>
                )}

                <a
                  href={whatsappCartUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handlePreviewAwareWhatsAppClick}
                  className={`storefront-btn-primary w-full min-h-[48px] px-5 py-3 ${btnShape} text-sm font-semibold inline-flex items-center justify-center gap-2`}
                  style={{
                    backgroundColor: p.primary,
                    color: p.primaryText,
                  }}
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Enviar pedido no WhatsApp</span>
                </a>

                <p className="text-[11px] text-center tabular-nums" style={{ color: p.textMuted }}>
                  WhatsApp para envio: {STOREFRONT_TEST_WHATSAPP.display}
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
