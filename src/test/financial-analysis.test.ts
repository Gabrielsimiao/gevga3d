import { describe, expect, it } from 'vitest';
import { expenseSummary, matchesPeriod, monthKey, soldProducts } from '@/features/gevga/utils/financial-analysis';
import type { ExpenseEntry, OrderItem } from '@/features/gevga/types';

const now = new Date('2027-01-09T12:00:00Z');
const expense: ExpenseEntry = {id:'expense',description:'Compra',category:'Filamentos',amount:40,date:'2026-12-10',paidDate:'2027-01-02',paymentMethod:'Pix',isPaid:true};
const order: OrderItem = {id:'order',orderNumber:'#1',customerId:'customer',customerName:'Cliente',items:[{id:'item',productId:'product',productName:'Peça',origin:'catalog',quantity:3}],totalValue:90,date:'2026-12-20',deliveryDate:'2027-01-02',completedDate:'2027-01-02',status:'Concluído'};

describe('Actual financial analysis', () => {
  it('has no category totals or product sales without records', () => {
    expect(expenseSummary([],now,6)).toEqual([]);
    expect(soldProducts([],now,6)).toEqual([]);
  });
  it('uses paid expenses and their payment date without invented category amounts', () => {
    expect(expenseSummary([expense,{...expense,id:'pending',amount:900,isPaid:false},{...expense,id:'old',paidDate:'2026-12-01'},{...expense,id:'future',paidDate:'2027-02-01'}],now,1)).toEqual([{category:'Filamentos',amount:40,share:100}]);
  });
  it('ranks quantities from completed orders rather than fixture sales', () => {
    expect(soldProducts([order,{...order,id:'second'},{...order,id:'pending',status:'Pendente'},{...order,id:'future',completedDate:'2027-02-01'}],now,1)).toEqual([{id:'product',name:'Peça',unitsSold:6}]);
  });
  it('moves month filters across the year instead of freezing December 2026', () => {
    expect(monthKey(now)).toBe('2027-01');
    expect(monthKey(now,-1)).toBe('2026-12');
    expect(matchesPeriod('2027-01-02','este-mes',now)).toBe(true);
    expect(matchesPeriod('2026-12-02','este-mes',now)).toBe(false);
    expect(matchesPeriod('2026-12-02','mes-anterior',now)).toBe(true);
    expect(matchesPeriod('2026-11-01','ultimos-3-meses',now)).toBe(true);
    expect(matchesPeriod('2026-10-31','ultimos-3-meses',now)).toBe(false);
    expect(matchesPeriod('2027-02-01','ultimos-3-meses',now)).toBe(false);
  });
  it('uses the chosen custom interval inclusively', () => {
    expect(matchesPeriod('2027-01-04','personalizado',now,'2027-01-03','2027-01-04')).toBe(true);
    expect(matchesPeriod('2027-01-05','personalizado',now,'2027-01-03','2027-01-04')).toBe(false);
  });
});