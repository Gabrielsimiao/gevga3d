import { describe, expect, it } from 'vitest';
import { updateMaterial, deleteMaterial } from '@/features/gevga/utils/material-management';
import { createWorkspaceEncoder, decodeWorkspace, emptySnapshot } from '@/features/gevga/persistence';
import type { MaterialItem } from '@/features/gevga/types';

const material: MaterialItem = {
  id: 'material', name: 'PLA', filamentType: 'PLA', colorName: 'Preto', colorHex: '#000000',
  packageWeightGrams: 1000, purchasePrice: 89.9, supplier: 'Fornecedor',
  availableStockGrams: 1000, minStockGrams: 200,
  purchaseHistory: [{ id: 'purchase', date: '2026-12-12', unitPrice: 89.9, quantityRolls: 1, supplier: 'Fornecedor' }],
};

describe('material management', () => {
  it('edits cadastro and stock without replacing history or stock threshold', () => {
    const updated = updateMaterial([material], { ...material, name: 'PETG azul', filamentType: 'PETG', colorName: 'Azul', availableStockGrams: 500, purchaseHistory: [], minStockGrams: 800 });
    expect(updated[0]).toMatchObject({ name: 'PETG azul', filamentType: 'PETG', colorName: 'Azul', availableStockGrams: 500, minStockGrams: 200 });
    expect(updated[0]?.purchaseHistory).toEqual(material.purchaseHistory);
  });
  it('deletes only the selected material', () => {
    const other = { ...material, id: 'other' };
    expect(deleteMaterial([material, other], material.id)).toEqual([other]);
  });
  it('persists edits and removes child purchases only when the material is deleted', () => {
    const state = decodeWorkspace(emptySnapshot());
    const encode = createWorkspaceEncoder();
    state.materials = updateMaterial([material], { ...material, name: 'Editado' });
    const snapshot = encode(state, 'owner');
    expect(decodeWorkspace(snapshot).materials[0]?.name).toBe('Editado');
    expect(snapshot.material_purchases).toHaveLength(1);
    state.materials = deleteMaterial(state.materials, material.id);
    const deleted = encode(state, 'owner');
    expect(deleted.materials).toHaveLength(0);
    expect(deleted.material_purchases).toHaveLength(0);
    expect(deleted.products).toEqual(snapshot.products);
    expect(deleted.orders).toEqual(snapshot.orders);
    expect(deleted.expenses).toEqual(snapshot.expenses);
  });
});