import { describe, expect, it } from 'vitest';
import { debitMaterial, validateMaterialDebit } from '@/features/gevga/utils/material-consumption';
import { materialStockPercent } from '@/features/gevga/utils/material-stock';
import { updateMaterial, deleteMaterial } from '@/features/gevga/utils/material-management';
import { createWorkspaceEncoder, decodeWorkspace, emptySnapshot, diffSnapshots } from '@/features/gevga/persistence';
import type { MaterialItem } from '@/features/gevga/types';

const material: MaterialItem = {
  id: 'material', name: 'PLA', filamentType: 'PLA', colorName: 'Preto', colorHex: '#000000',
  packageWeightGrams: 1000, purchasePrice: 89.9, supplier: 'Fornecedor',
  availableStockGrams: 1000, minStockGrams: 800,
  purchaseHistory: [{ id: 'purchase', date: '2026-12-13', unitPrice: 89.9, quantityRolls: 1, supplier: 'Fornecedor' }],
};
const date = '2026-12-13T23:00:00.000Z';

describe('material debit', () => {
  it('subtracts grams, updates progress and low-stock condition, and records date and reason', () => {
    const result = debitMaterial(material, '  Pedido 104  ', 250, 'debit', date);
    expect(result.availableStockGrams).toBe(750);
    expect(materialStockPercent(result)).toBe(75);
    expect(result.availableStockGrams < result.minStockGrams).toBe(true);
    expect(result.consumptionHistory).toEqual([{id:'debit', date, reason:'Pedido 104', grams:250}]);
    expect(material.availableStockGrams).toBe(1000);
    expect(result.purchaseHistory).toEqual(material.purchaseHistory);
  });
  it.each([0, -1, NaN, Infinity])('rejects nonpositive or invalid grams: %s', grams => {
    expect(validateMaterialDebit(1000, grams)).not.toBeNull();
    expect(() => debitMaterial(material, 'Teste', grams, 'id', date)).toThrow();
  });
  it('rejects more than available, including a repeated debit against the new balance', () => {
    expect(() => debitMaterial(material, 'Teste', 1001, 'id', date)).toThrow();
    const result = debitMaterial(material, 'Teste', 750, 'id', date);
    expect(() => debitMaterial(result, 'Teste', 251, 'id2', date)).toThrow();
  });
  it('allows full consumption and decimal grams without negative stock', () => {
    expect(debitMaterial(material, '', 1000, 'id', date).availableStockGrams).toBe(0);
    const result = debitMaterial({...material, availableStockGrams:0.3}, '', 0.1, 'id', date);
    expect(result.availableStockGrams).toBe(0.2);
    expect(debitMaterial(result, '', 0.2, 'id2', date).availableStockGrams).toBe(0);
  });
  it('persists stock and history together, keeps withdrawals on edit, and deletes with material', () => {
    const encode = createWorkspaceEncoder();
    const state = decodeWorkspace(emptySnapshot());
    state.materials = [material];
    const before = encode(state, 'owner');
    const debited = debitMaterial(material, 'Peça', 100, 'id', date);
    state.materials = updateMaterial([debited], {...debited, name:'Editado', consumptionHistory:[]});
    const after = encode(state, 'owner');
    const loaded = decodeWorkspace(after).materials[0];
    expect(loaded?.consumptionHistory).toEqual(debited.consumptionHistory);
    expect(loaded?.availableStockGrams).toBe(900);
    expect(diffSnapshots(before, after)['materials']?.upsert[0]).toMatchObject({available_stock_grams:900, consumption_history:debited.consumptionHistory});
    state.materials = deleteMaterial(state.materials, material.id);
    expect(encode(state, 'owner').materials).toEqual([]);
  });
});
