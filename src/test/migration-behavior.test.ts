import { describe, expect, it } from "vitest";
import {
  calculateFdmPricing,
  createInitialCalculatorState,
} from "@/features/gevga/utils/calculator3d";
import { INITIAL_SITE_THEMES, resolveEffectiveSiteTheme } from "@/features/gevga/data/siteThemes";
import { buildWhatsAppLink, formatCartWhatsAppMessage } from "@/features/gevga/utils/whatsapp";
import { INITIAL_PRODUCTS } from "@/features/gevga/data/mockData";
import { omitFields, optionalField } from "@/features/gevga/utils/optional";

describe("Migrated source business behavior", () => {
  it("keeps 30% margin pricing for 100g of a R$100/kg spool", () => {
    const state = createInitialCalculatorState();
    const material = state.materials[0];
    if (!material) throw new Error("Initial material missing");
    const result = calculateFdmPricing({
      ...state,
      weightPerPieceGrams: "100",
      materials: [{ ...material, consumptionGrams: "100", spoolPrice: "100" }],
    });
    expect(result.productionCostTotal).toBe(10);
    expect(result.suggestedPriceTotal).toBeCloseTo(14.285714);
    expect(result.calculatedMarginPercent).toBeCloseTo(30);
  });

  it("keeps the source WhatsApp destination and two-item subtotal", () => {
    const product = INITIAL_PRODUCTS[0];
    if (!product) throw new Error("Product missing");
    const message = formatCartWhatsAppMessage({
      brandName: "GEVGA 3D",
      items: [{ product, quantity: 2 }],
    });
    const url = new URL(buildWhatsAppLink(message));
    expect(url.pathname).toBe("/553587216245");
    expect(url.searchParams.get("text")).toContain("2x Organizador Hexagonal Modular");
    expect(message.replace(/\s/g, " ")).toContain("240,00");
  });

  it("uses scheduled themes through their end and returns to default afterward", () => {
    const seasonal = INITIAL_SITE_THEMES.find((theme) => theme.id === "natal");
    if (!seasonal) throw new Error("Seasonal theme missing");
    const themes = [
      ...INITIAL_SITE_THEMES.filter((theme) => theme.id !== "natal"),
      {
        ...seasonal,
        schedule: { enabled: true, startAt: "2026-12-01T00:00:00Z", endAt: "2026-12-25T23:59:59Z" },
      },
    ];
    expect(
      resolveEffectiveSiteTheme(themes, "default", new Date("2026-12-25T23:59:59Z")).theme.id,
    ).toBe("natal");
    expect(
      resolveEffectiveSiteTheme(themes, "default", new Date("2026-12-26T00:00:00Z")).theme.id,
    ).toBe("default");
  });

  it("removes completed dates and disabled schedules rather than retaining stale optional fields", () => {
    const previous = {
      status: "Concluído",
      completedDate: "2026-12-08",
      schedule: { enabled: true },
    };
    const updated = {
      ...omitFields(previous, "completedDate", "schedule"),
      ...optionalField("completedDate", undefined),
      ...optionalField("schedule", undefined),
    };
    expect(Object.hasOwn(updated, "completedDate")).toBe(false);
    expect(Object.hasOwn(updated, "schedule")).toBe(false);
  });
});
