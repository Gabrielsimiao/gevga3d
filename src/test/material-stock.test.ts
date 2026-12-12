import { describe, expect, it } from 'vitest';
import { materialStockPercent } from '@/features/gevga/utils/material-stock';

function stock(availableStockGrams: number, rolls = 1, packageWeightGrams = 1000) {
  return { availableStockGrams, packageWeightGrams, purchaseHistory: [{ id: 'purchase', date: '2026-12-12', unitPrice: 0, quantityRolls: rolls, supplier: '' }] };
}

describe('material stock percentage', () => {
  it('shows a full unused one-kilogram roll', () => {
    expect(materialStockPercent(stock(1000))).toBe(100);
  });
  it('shows multiple unused rolls as full stock', () => {
    const material = stock(2000);
    material.purchaseHistory.push({ ...material.purchaseHistory[0]!, id: 'second' });
    expect(materialStockPercent(material)).toBe(100);
  });
  it('decreases in proportion to material used', () => {
    expect(materialStockPercent(stock(500))).toBe(50);
    expect(materialStockPercent(stock(1500, 2))).toBe(75);
  });
  it('uses the actual package weight', () => {
    expect(materialStockPercent(stock(250, 1, 500))).toBe(50);
  });
  it('falls back to one package when purchase history is absent', () => {
    expect(materialStockPercent({ ...stock(1000), purchaseHistory: [] })).toBe(100);
  });
  it('keeps empty and invalid stock within zero to one hundred', () => {
    expect(materialStockPercent(stock(0))).toBe(0);
    expect(materialStockPercent(stock(-100))).toBe(0);
    expect(materialStockPercent(stock(2000))).toBe(100);
    expect(materialStockPercent(stock(0, 1, 0))).toBe(0);
  });
});