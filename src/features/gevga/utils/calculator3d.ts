import { optionalField } from "@/features/gevga/utils/optional";
export type CalculatorFilamentType = "PLA" | "PLA+" | "PETG" | "ABS" | "ASA" | "TPU" | "Outros";

export type ProjectInputMode = "per-piece" | "batch-total";

export interface CalculatorMaterialRow {
  id: string;
  name: string;
  filamentType: CalculatorFilamentType;
  consumptionGrams: string;
  spoolPrice: string;
  spoolWeightGrams: string;
  syncedWithProject?: boolean;
}

export interface CalculatorFormState {
  // Seção 1: Informações do projeto
  projectName: string;
  quantity: string;
  inputMode: ProjectInputMode;
  weightPerPieceGrams: string;
  printHoursPerPiece: string;
  printMinutesPerPiece: string;
  totalBatchWeightGrams: string;
  totalBatchHours: string;
  totalBatchMinutes: string;

  // Seção 2: Materiais e filamentos
  materials: CalculatorMaterialRow[];

  // Seção 3: Máquina e operação
  printerPowerWatts: string;
  electricityRatePerKwh: string;
  laborHourlyRate: string;
  finishingMinutesPerPiece: string;
  packagingCostPerPiece: string;
  otherSuppliesPerPiece: string;

  // Seção 3 (avançado recolhível)
  printerAcquisitionValue: string;
  printerResidualValue: string;
  printerUsefulLifeHours: string;
  maintenanceReservePerHour: string;
  failureWastePercent: string;

  // Seção 4: Venda e margem
  desiredProfitMarginPercent: string;
  marketplaceCommissionPercent: string;
  paymentFeePercent: string;
  salesTaxPercent: string;
  fixedSellingFee: string;
  sellerShippingCost: string;
  plannedDiscountPercent: string;
}

export interface MaterialCalculationDetail {
  id: string;
  name: string;
  filamentType: CalculatorFilamentType;
  consumptionGrams: number;
  spoolPrice: number;
  spoolWeightGrams: number;
  costPerGram: number;
  totalCost: number;
}

export interface CalculatorBreakdownRow {
  id: string;
  label: string;
  detail?: string;
  perPiece: number;
  totalOrder: number;
  sharePercent: number;
  category: "cost" | "fee" | "subtotal" | "profit";
}

export interface CalculatorResult {
  isValid: boolean;
  validationErrors: string[];
  quantity: number;
  weightPerPieceGrams: number;
  totalWeightGrams: number;
  printHoursPerPiece: number;
  totalPrintHours: number;
  totalMaterialGramsEntered: number;
  materialsDetail: MaterialCalculationDetail[];
  totalMaterialCost: number;
  energyConsumedKwh: number;
  totalEnergyCost: number;
  depreciationPerHour: number;
  totalDepreciationCost: number;
  totalMaintenanceCost: number;
  totalLaborFinishingCost: number;
  totalPackagingCost: number;
  totalOtherSuppliesCost: number;
  totalFailureWasteCost: number;
  productionCostTotal: number;
  productionCostPerPiece: number;
  sellerShippingCost: number;
  fixedSellingFee: number;
  variableFeesRatePercent: number;
  variableFeesTotal: number;
  totalSellingFees: number;
  totalAdditionalCosts: number;
  totalAllCosts: number;
  suggestedPriceTotal: number;
  suggestedPricePerPiece: number;
  listPriceBeforeDiscountTotal: number;
  listPriceBeforeDiscountPerPiece: number;
  plannedDiscountPercent: number;
  estimatedProfitTotal: number;
  estimatedProfitPerPiece: number;
  calculatedMarginPercent: number;
  breakdownRows: CalculatorBreakdownRow[];
}

export function createEmptyMaterialRow(syncedWithProject = false): CalculatorMaterialRow {
  return {
    id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    filamentType: "PLA",
    consumptionGrams: "",
    spoolPrice: "",
    spoolWeightGrams: "1000",
    syncedWithProject,
  };
}

export function createInitialCalculatorState(): CalculatorFormState {
  return {
    projectName: "",
    quantity: "1",
    inputMode: "per-piece",
    weightPerPieceGrams: "",
    printHoursPerPiece: "",
    printMinutesPerPiece: "",
    totalBatchWeightGrams: "",
    totalBatchHours: "",
    totalBatchMinutes: "",
    materials: [createEmptyMaterialRow(true)],
    printerPowerWatts: "",
    electricityRatePerKwh: "",
    laborHourlyRate: "",
    finishingMinutesPerPiece: "",
    packagingCostPerPiece: "",
    otherSuppliesPerPiece: "",
    printerAcquisitionValue: "",
    printerResidualValue: "",
    printerUsefulLifeHours: "",
    maintenanceReservePerHour: "",
    failureWastePercent: "",
    desiredProfitMarginPercent: "30",
    marketplaceCommissionPercent: "0",
    paymentFeePercent: "0",
    salesTaxPercent: "0",
    fixedSellingFee: "0",
    sellerShippingCost: "0",
    plannedDiscountPercent: "0",
  };
}

export function parsePositiveNumber(raw: string): {
  value: number;
  isNegative: boolean;
  isInvalid: boolean;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, isNegative: false, isInvalid: false };
  const normalized = trimmed.replace(",", ".");
  const num = Number(normalized);
  if (!Number.isFinite(num)) {
    return { value: 0, isNegative: false, isInvalid: true };
  }
  if (num < 0) {
    return { value: 0, isNegative: true, isInvalid: true };
  }
  return { value: num, isNegative: false, isInvalid: false };
}

export function formatDurationHours(totalHours: number): string {
  if (!Number.isFinite(totalHours) || totalHours <= 0) return "0h 00min";
  const totalMinutes = Math.round(totalHours * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}min`;
}

export function calculateFdmPricing(state: CalculatorFormState): CalculatorResult {
  const validationErrors: string[] = [];

  const checkField = (raw: string, label: string): number => {
    const parsed = parsePositiveNumber(raw);
    if (parsed.isNegative) {
      validationErrors.push(`${label} não pode ser negativo.`);
    } else if (parsed.isInvalid) {
      validationErrors.push(`${label} possui um valor inválido.`);
    }
    return parsed.value;
  };

  // 1. Project info
  const rawQuantity = checkField(state.quantity, "Quantidade de peças");
  if (state.quantity.trim() !== "" && rawQuantity < 1) {
    validationErrors.push("A quantidade de peças deve ser de pelo menos 1 unidade.");
  }
  const quantity = Math.max(1, Math.floor(rawQuantity || 1));

  let weightPerPieceGrams = 0;
  let totalWeightGrams = 0;
  let printHoursPerPiece = 0;
  let totalPrintHours = 0;

  if (state.inputMode === "per-piece") {
    weightPerPieceGrams = checkField(state.weightPerPieceGrams, "Peso por peça");
    const hrs = checkField(state.printHoursPerPiece, "Horas de impressão por peça");
    const mins = checkField(state.printMinutesPerPiece, "Minutos de impressão por peça");
    if (mins >= 60) {
      validationErrors.push("Os minutos por peça devem ser menores que 60.");
    }
    printHoursPerPiece = hrs + Math.min(59, mins) / 60;
    totalWeightGrams = weightPerPieceGrams * quantity;
    totalPrintHours = printHoursPerPiece * quantity;
  } else {
    totalWeightGrams = checkField(state.totalBatchWeightGrams, "Consumo total do lote");
    const hrs = checkField(state.totalBatchHours, "Horas totais do lote");
    const mins = checkField(state.totalBatchMinutes, "Minutos totais do lote");
    if (mins >= 60) {
      validationErrors.push("Os minutos totais do lote devem ser menores que 60.");
    }
    totalPrintHours = hrs + Math.min(59, mins) / 60;
    weightPerPieceGrams = totalWeightGrams / quantity;
    printHoursPerPiece = totalPrintHours / quantity;
  }

  // 2. Materials
  const materialsDetail: MaterialCalculationDetail[] = state.materials.map((row, idx) => {
    const labelPrefix = row.name.trim() || `Material ${idx + 1}`;
    const consumptionGrams = checkField(row.consumptionGrams, `Consumo (${labelPrefix})`);
    const spoolPrice = checkField(row.spoolPrice, `Preço do rolo (${labelPrefix})`);
    const spoolWeightGrams = checkField(row.spoolWeightGrams, `Peso do rolo (${labelPrefix})`);

    if (consumptionGrams > 0 && spoolPrice > 0 && spoolWeightGrams <= 0) {
      validationErrors.push(`Peso do rolo (${labelPrefix}) deve ser maior que zero.`);
    }

    const costPerGram = spoolWeightGrams > 0 ? spoolPrice / spoolWeightGrams : 0;
    const totalCost = consumptionGrams * costPerGram;

    return {
      id: row.id,
      name: labelPrefix,
      filamentType: row.filamentType,
      consumptionGrams,
      spoolPrice,
      spoolWeightGrams,
      costPerGram,
      totalCost,
    };
  });

  const totalMaterialGramsEntered = materialsDetail.reduce((sum, m) => sum + m.consumptionGrams, 0);
  const totalMaterialCost = materialsDetail.reduce((sum, m) => sum + m.totalCost, 0);

  // 3. Machine & operation
  const printerPowerWatts = checkField(state.printerPowerWatts, "Potência da impressora");
  const electricityRatePerKwh = checkField(state.electricityRatePerKwh, "Tarifa de energia");
  const energyConsumedKwh = (printerPowerWatts * totalPrintHours) / 1000;
  const totalEnergyCost = energyConsumedKwh * electricityRatePerKwh;

  const laborHourlyRate = checkField(state.laborHourlyRate, "Valor da hora de mão de obra");
  const finishingMinutesPerPiece = checkField(
    state.finishingMinutesPerPiece,
    "Tempo de acabamento por peça",
  );
  const totalLaborFinishingCost = ((finishingMinutesPerPiece * quantity) / 60) * laborHourlyRate;

  const packagingCostPerPiece = checkField(
    state.packagingCostPerPiece,
    "Custo de embalagem por peça",
  );
  const totalPackagingCost = packagingCostPerPiece * quantity;

  const otherSuppliesPerPiece = checkField(state.otherSuppliesPerPiece, "Outros insumos por peça");
  const totalOtherSuppliesCost = otherSuppliesPerPiece * quantity;

  // Advanced optional machine costs
  const acquisitionValue = checkField(
    state.printerAcquisitionValue,
    "Valor de aquisição da impressora",
  );
  const residualValue = checkField(state.printerResidualValue, "Valor residual da impressora");
  const usefulLifeHours = checkField(
    state.printerUsefulLifeHours,
    "Vida útil estimada da impressora",
  );

  if (acquisitionValue > 0 && residualValue > acquisitionValue) {
    validationErrors.push(
      "O valor residual da impressora não pode ser maior que o valor de aquisição.",
    );
  }

  const depreciationPerHour =
    acquisitionValue > 0 && usefulLifeHours > 0
      ? Math.max(0, (acquisitionValue - residualValue) / usefulLifeHours)
      : 0;
  const totalDepreciationCost = depreciationPerHour * totalPrintHours;

  const maintenanceReservePerHour = checkField(
    state.maintenanceReservePerHour,
    "Reserva de manutenção por hora",
  );
  const totalMaintenanceCost = maintenanceReservePerHour * totalPrintHours;

  const failureWastePercent = checkField(
    state.failureWastePercent,
    "Percentual de falhas e desperdícios",
  );
  const printBaseForFailure =
    totalMaterialCost + totalEnergyCost + totalDepreciationCost + totalMaintenanceCost;
  const totalFailureWasteCost = printBaseForFailure * (failureWastePercent / 100);

  // Production cost subtotal (excluding selling channel fees & seller shipping)
  const productionCostTotal =
    totalMaterialCost +
    totalEnergyCost +
    totalDepreciationCost +
    totalMaintenanceCost +
    totalLaborFinishingCost +
    totalPackagingCost +
    totalOtherSuppliesCost +
    totalFailureWasteCost;

  const productionCostPerPiece = productionCostTotal / quantity;

  // 4. Selling & margin
  const desiredMarginPct = checkField(state.desiredProfitMarginPercent, "Margem de lucro desejada");
  const marketplacePct = checkField(state.marketplaceCommissionPercent, "Comissão de marketplace");
  const paymentFeePct = checkField(state.paymentFeePercent, "Taxa de pagamento");
  const salesTaxPct = checkField(state.salesTaxPercent, "Imposto sobre venda");
  const fixedSellingFee = checkField(state.fixedSellingFee, "Tarifa fixa de venda");
  const sellerShippingCost = checkField(state.sellerShippingCost, "Frete pago pelo vendedor");
  const plannedDiscountPercent = checkField(state.plannedDiscountPercent, "Desconto planejado");

  if (plannedDiscountPercent >= 100) {
    validationErrors.push("O desconto planejado deve ser menor que 100%.");
  }

  const variableFeesRatePercent = marketplacePct + paymentFeePct + salesTaxPct;
  const combinedMarginAndFeesPct = desiredMarginPct + variableFeesRatePercent;

  if (combinedMarginAndFeesPct >= 100) {
    validationErrors.push(
      "A soma da margem de lucro desejada com as taxas percentuais de venda deve ser menor que 100%.",
    );
  }

  const denominator = 1 - combinedMarginAndFeesPct / 100;
  const basePlusFixed = productionCostTotal + fixedSellingFee + sellerShippingCost;

  const isPricingMathematicallyValid =
    denominator > 0 && plannedDiscountPercent < 100 && validationErrors.length === 0;

  const suggestedPriceTotal =
    denominator > 0 && basePlusFixed > 0 ? basePlusFixed / denominator : 0;
  const suggestedPricePerPiece = suggestedPriceTotal / quantity;

  const discountFactor =
    plannedDiscountPercent > 0 && plannedDiscountPercent < 100
      ? 1 - plannedDiscountPercent / 100
      : 1;
  const listPriceBeforeDiscountTotal =
    discountFactor > 0 ? suggestedPriceTotal / discountFactor : suggestedPriceTotal;
  const listPriceBeforeDiscountPerPiece = listPriceBeforeDiscountTotal / quantity;

  const variableFeesTotal = suggestedPriceTotal * (variableFeesRatePercent / 100);
  const totalSellingFees = variableFeesTotal + fixedSellingFee;
  const totalAdditionalCosts = totalFailureWasteCost + sellerShippingCost;
  const totalAllCosts = productionCostTotal + sellerShippingCost + totalSellingFees;

  const estimatedProfitTotal = Math.max(0, suggestedPriceTotal - totalAllCosts);
  const estimatedProfitPerPiece = estimatedProfitTotal / quantity;
  const calculatedMarginPercent =
    suggestedPriceTotal > 0 ? (estimatedProfitTotal / suggestedPriceTotal) * 100 : 0;

  // Build "Para onde vai cada centavo" breakdown rows (omitting unused optional charges)
  const share = (val: number) => (suggestedPriceTotal > 0 ? (val / suggestedPriceTotal) * 100 : 0);

  const breakdownRows: CalculatorBreakdownRow[] = [];

  breakdownRows.push({
    id: "materials",
    label: "Materiais utilizados",
    ...optionalField(
      "detail",
      totalMaterialGramsEntered > 0
        ? `${totalMaterialGramsEntered.toFixed(0)} g de filamento`
        : undefined,
    ),
    perPiece: totalMaterialCost / quantity,
    totalOrder: totalMaterialCost,
    sharePercent: share(totalMaterialCost),
    category: "cost",
  });

  breakdownRows.push({
    id: "energy",
    label: "Energia elétrica",
    ...optionalField(
      "detail",
      energyConsumedKwh > 0 ? `${energyConsumedKwh.toFixed(2)} kWh consumidos` : undefined,
    ),
    perPiece: totalEnergyCost / quantity,
    totalOrder: totalEnergyCost,
    sharePercent: share(totalEnergyCost),
    category: "cost",
  });

  if (totalDepreciationCost > 0) {
    breakdownRows.push({
      id: "depreciation",
      label: "Depreciação da impressora",
      perPiece: totalDepreciationCost / quantity,
      totalOrder: totalDepreciationCost,
      sharePercent: share(totalDepreciationCost),
      category: "cost",
    });
  }

  if (totalMaintenanceCost > 0) {
    breakdownRows.push({
      id: "maintenance",
      label: "Reserva de manutenção",
      perPiece: totalMaintenanceCost / quantity,
      totalOrder: totalMaintenanceCost,
      sharePercent: share(totalMaintenanceCost),
      category: "cost",
    });
  }

  if (totalLaborFinishingCost > 0) {
    breakdownRows.push({
      id: "labor",
      label: "Mão de obra e acabamento",
      detail: `${finishingMinutesPerPiece} min/peça`,
      perPiece: totalLaborFinishingCost / quantity,
      totalOrder: totalLaborFinishingCost,
      sharePercent: share(totalLaborFinishingCost),
      category: "cost",
    });
  }

  if (totalPackagingCost > 0) {
    breakdownRows.push({
      id: "packaging",
      label: "Embalagens",
      perPiece: totalPackagingCost / quantity,
      totalOrder: totalPackagingCost,
      sharePercent: share(totalPackagingCost),
      category: "cost",
    });
  }

  if (totalOtherSuppliesCost > 0) {
    breakdownRows.push({
      id: "supplies",
      label: "Outros insumos e acabamentos",
      perPiece: totalOtherSuppliesCost / quantity,
      totalOrder: totalOtherSuppliesCost,
      sharePercent: share(totalOtherSuppliesCost),
      category: "cost",
    });
  }

  if (totalAdditionalCosts > 0) {
    const parts: string[] = [];
    if (totalFailureWasteCost > 0) {
      parts.push(`Falhas (${failureWastePercent}%)`);
    }
    if (sellerShippingCost > 0) {
      parts.push("Frete do vendedor");
    }
    breakdownRows.push({
      id: "additional",
      label: "Custos adicionais",
      detail: parts.join(" + "),
      perPiece: totalAdditionalCosts / quantity,
      totalOrder: totalAdditionalCosts,
      sharePercent: share(totalAdditionalCosts),
      category: "cost",
    });
  }

  if (totalSellingFees > 0) {
    const feeParts: string[] = [];
    if (marketplacePct > 0) feeParts.push(`Comissão ${marketplacePct}%`);
    if (paymentFeePct > 0) feeParts.push(`Pagamento ${paymentFeePct}%`);
    if (salesTaxPct > 0) feeParts.push(`Imposto ${salesTaxPct}%`);
    if (fixedSellingFee > 0) feeParts.push("Tarifa fixa");
    breakdownRows.push({
      id: "selling-fees",
      label: "Taxas de venda",
      detail: feeParts.join(" · "),
      perPiece: totalSellingFees / quantity,
      totalOrder: totalSellingFees,
      sharePercent: share(totalSellingFees),
      category: "fee",
    });
  }

  breakdownRows.push({
    id: "total-cost",
    label: "Custo total",
    detail: "Produção + custos adicionais + taxas de venda",
    perPiece: totalAllCosts / quantity,
    totalOrder: totalAllCosts,
    sharePercent: share(totalAllCosts),
    category: "subtotal",
  });

  breakdownRows.push({
    id: "profit",
    label: "Lucro estimado",
    ...optionalField(
      "detail",
      suggestedPriceTotal > 0
        ? `${calculatedMarginPercent.toFixed(1)}% sobre o preço final`
        : undefined,
    ),
    perPiece: estimatedProfitPerPiece,
    totalOrder: estimatedProfitTotal,
    sharePercent: share(estimatedProfitTotal),
    category: "profit",
  });

  return {
    isValid: isPricingMathematicallyValid,
    validationErrors,
    quantity,
    weightPerPieceGrams,
    totalWeightGrams,
    printHoursPerPiece,
    totalPrintHours,
    totalMaterialGramsEntered,
    materialsDetail,
    totalMaterialCost,
    energyConsumedKwh,
    totalEnergyCost,
    depreciationPerHour,
    totalDepreciationCost,
    totalMaintenanceCost,
    totalLaborFinishingCost,
    totalPackagingCost,
    totalOtherSuppliesCost,
    totalFailureWasteCost,
    productionCostTotal,
    productionCostPerPiece,
    sellerShippingCost,
    fixedSellingFee,
    variableFeesRatePercent,
    variableFeesTotal,
    totalSellingFees,
    totalAdditionalCosts,
    totalAllCosts,
    suggestedPriceTotal,
    suggestedPricePerPiece,
    listPriceBeforeDiscountTotal,
    listPriceBeforeDiscountPerPiece,
    plannedDiscountPercent,
    estimatedProfitTotal,
    estimatedProfitPerPiece,
    calculatedMarginPercent,
    breakdownRows,
  };
}
