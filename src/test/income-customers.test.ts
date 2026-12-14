import { describe, expect, it } from 'vitest';
import { customerIncomeSummary, findDuplicateCustomer, renameCustomerIncomes } from '@/features/gevga/utils/income-customers';
import { createWorkspaceEncoder, decodeWorkspace, emptySnapshot, diffSnapshots } from '@/features/gevga/persistence';
import type { IncomeEntry } from '@/features/gevga/types';
const income: IncomeEntry = { id:'income', customerId:'customer', customerName:'Ana', description:'Peça',category:'Produtos',amount:40,date:'2026-12-14',paymentMethod:'Pix',isPaid:true };
describe('income customers', () => {
  it('keeps renamed customers synchronized only on their linked incomes', () => {
    const other = {...income,id:'other',customerId:'other',customerName:'Outro'};
    const result = renameCustomerIncomes([income, other], 'customer', 'Ana atualizada');
    expect(result[0]?.customerName).toBe('Ana atualizada');
    expect(result[1]).toBe(other);
    expect(income.customerName).toBe('Ana');
  });
  it('counts received and pending entries for only the selected customer', () => {
    const summary = customerIncomeSummary([income, {...income,id:'pending',amount:15,isPaid:false}, {...income,id:'other',customerId:'other',amount:900}], 'customer');
    expect(summary.received).toBe(40); expect(summary.pending).toBe(15); expect(summary.total).toBe(55); expect(summary.entries).toHaveLength(2);
  });
  it('keeps unlinked historical receipts out of customer profiles', () => {
    const {customerId: _id, ...unlinked} = income;
    expect(customerIncomeSummary([unlinked], 'customer').total).toBe(0);
  });
  it('persists the customer relationship and clears it on unlink', () => {
    const state = decodeWorkspace(emptySnapshot());
    state.customers = [{id:'customer',name:'Ana',phone:'11999999999',createdAt:'2026-12-14'}]; state.incomes = [income];
    const encode = createWorkspaceEncoder(); const rows = encode(state,'owner');
    expect(rows.incomes[0]?.['customer_id']).toBe(rows.customers[0]?.['id']);
    expect(decodeWorkspace(rows).incomes[0]?.customerName).toBe('Ana');
    const {customerId: _id, customerName: _name, ...unlinked} = income;
    state.incomes = [unlinked];
    expect(diffSnapshots(rows,encode(state,'owner'))['incomes']?.upsert[0]?.['customer_id']).toBeNull();
  });
  it('prevents duplicate names or normalized phones but allows editing the same customer', () => {
    const customers = [{id:'customer',name:'Ana',phone:'(11) 99999-9999',createdAt:'2026-12-14'}];
    expect(findDuplicateCustomer(customers,' ana ','1234')?.id).toBe('customer');
    expect(findDuplicateCustomer(customers,'Outro','11999999999')?.id).toBe('customer');
    expect(findDuplicateCustomer(customers,'Ana','11999999999','customer')).toBeUndefined();
  });
});
