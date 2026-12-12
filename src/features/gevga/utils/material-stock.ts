import type { MaterialItem } from '../types';

// Purchased rolls define the full stock, not an arbitrary fixed weight.
export function materialStockPercent(material: Pick<MaterialItem, 'availableStockGrams' | 'packageWeightGrams' | 'purchaseHistory'>): number {
  const rolls = material.purchaseHistory.reduce((total, purchase) => total + Math.max(0, purchase.quantityRolls), 0);
  const capacity = material.packageWeightGrams * (rolls || 1);
  if (capacity <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(material.availableStockGrams / capacity * 100)));
}