import { describe, expect, it } from 'vitest';
import { parseProductColors } from '@/features/gevga/utils/product-colors';
import { createWorkspaceEncoder, decodeWorkspace, emptySnapshot, publicProduct } from '@/features/gevga/persistence';

describe('available product colors', () => {
  it('supports multiple named colors without duplicates or empty entries', () => {
    expect(parseProductColors(' Preto, Branco; Azul\n preto, ,')).toEqual(['Preto', 'Branco', 'Azul']);
  });
  it('allows a product without specified colors', () => {
    expect(parseProductColors('')).toEqual([]);
  });
  it('preserves available colors across a workspace roundtrip and public mapping', () => {
    const state = decodeWorkspace(emptySnapshot());
    state.products = [{ id: 'piece', name: 'Peça', description: '', category: '', productionCost: 10, salePrice: 20, status: 'Ativo', visibleInStorefront: true, estimatedPrintTime: '', weightGrams: 0, availableColors: ['Preto', 'Azul'] }];
    const rows = createWorkspaceEncoder()(state, 'owner');
    expect(decodeWorkspace(rows).products[0]?.availableColors).toEqual(['Preto', 'Azul']);
    const row = rows.products[0];
    if (!row) throw new Error('Missing encoded product');
    expect(publicProduct(row).availableColors).toEqual(['Preto', 'Azul']);
    expect(publicProduct(row).productionCost).toBe(0);
  });
});