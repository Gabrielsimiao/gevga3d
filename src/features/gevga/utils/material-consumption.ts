import type { MaterialItem } from '../types';

export function validateMaterialDebit(stock: number, grams: number): string | null {
  if (!Number.isFinite(grams) || grams <= 0) return 'Informe uma quantidade de gramas maior que zero.';
  if (grams > stock) return 'As gramas usadas não podem ultrapassar o estoque disponível.';
  return null;
}

export function debitMaterial(material: MaterialItem, reason: string, grams: number, id: string, date: string): MaterialItem {
  const error = validateMaterialDebit(material.availableStockGrams, grams);
  if (error) throw new Error(error);
  return {
    ...material,
    availableStockGrams: Number((material.availableStockGrams - grams).toFixed(6)),
    consumptionHistory: [...(material.consumptionHistory ?? []), { id, date, reason: reason.trim(), grams }],
  };
}