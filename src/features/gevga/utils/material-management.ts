import type { MaterialItem } from '../types';

export function updateMaterial(materials: MaterialItem[], updated: MaterialItem): MaterialItem[] {
  return materials.map(material => material.id === updated.id
    ? { ...updated, purchaseHistory: material.purchaseHistory, consumptionHistory: material.consumptionHistory ?? [], minStockGrams: material.minStockGrams }
    : material);
}

export function deleteMaterial(materials: MaterialItem[], materialId: string): MaterialItem[] {
  return materials.filter(material => material.id !== materialId);
}