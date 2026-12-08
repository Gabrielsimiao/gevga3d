import { describe,expect,it } from 'vitest';
import { createWorkspaceEncoder,decodeWorkspace,diffSnapshots,emptySnapshot,publicProduct } from '@/features/gevga/persistence';
import { dashboardTotals,monthlyCashflow } from '@/features/gevga/utils/cashflow';
import type { IncomeEntry, ExpenseEntry } from '@/features/gevga/types';
describe('Supabase workspace persistence',()=>{
  it('starts dashboard financial indicators at zero without fictitious balances',()=>{
    expect(dashboardTotals([],[],new Date('2026-12-08T00:00:00Z'))).toEqual({totalIncomesMonth:0,totalExpensesMonth:0,monthResult:0,currentBalance:0});
  });
  it('calculates dashboard indicators from real paid records for the current month',()=>{
    const incomes:IncomeEntry[]=[
      {id:'i',description:'Venda',category:'Produtos',amount:120,date:'2026-12-08',paymentMethod:'Pix',isPaid:true},
      {id:'pending',description:'Pendente',category:'Produtos',amount:500,date:'2026-12-08',paymentMethod:'Pix',isPaid:false},
      {id:'old',description:'Anterior',category:'Produtos',amount:40,date:'2026-11-08',paymentMethod:'Pix',isPaid:true},
      {id:'later',description:'Janeiro',category:'Produtos',amount:70,date:'2026-12-08',paidDate:'2027-01-02',paymentMethod:'Pix',isPaid:true},
    ];
    const expenses:ExpenseEntry[]=[{id:'e',description:'Compra',category:'Insumos',amount:30,date:'2026-12-08',paymentMethod:'Pix',isPaid:true}];
    expect(dashboardTotals(incomes,expenses,new Date('2026-12-08T00:00:00Z'))).toEqual({totalIncomesMonth:120,totalExpensesMonth:30,monthResult:90,currentBalance:200});
    expect(dashboardTotals(incomes,expenses,new Date('2027-01-08T00:00:00Z')).totalIncomesMonth).toBe(70);
  });
  it('keeps private production cost out of the public product mapping',()=>{
    expect(publicProduct({id:'p',name:'Peça',sale_price:95,production_cost:42}).productionCost).toBe(0);
  });
  it('loads a new account without demo orders or financial entries',()=>{
    const state=decodeWorkspace(emptySnapshot());
    expect(state.orders).toEqual([]);expect(state.products).toEqual([]);expect(state.incomes).toEqual([]);expect(state.expenses).toEqual([]);
  });
  it('preserves supplier/material and purchase relationships',()=>{
    const state=decodeWorkspace(emptySnapshot());
    state.suppliers=[{id:'sup-new',name:'Fornecedor',phone:'',status:'Ativo',createdAt:'2026-12-08'}];
    state.materials=[{id:'mat-new',name:'PLA',filamentType:'PLA',colorName:'Azul',colorHex:'#0000ff',packageWeightGrams:1000,purchasePrice:100,supplierId:'sup-new',supplier:'Fornecedor',availableStockGrams:1000,minStockGrams:200,purchaseHistory:[{id:'purchase-new',date:'2026-12-08',unitPrice:100,quantityRolls:1,supplierId:'sup-new',supplier:'Fornecedor'}]}];
    const encode=createWorkspaceEncoder(),rows=encode(state,'owner');
    expect(rows.materials[0]?.['supplier_id']).toBe(rows.suppliers[0]?.['id']);
    expect(rows.material_purchases[0]?.['material_id']).toBe(rows.materials[0]?.['id']);
    expect(encode(state,'owner').material_purchases[0]?.['id']).toBe(rows.material_purchases[0]?.['id']);
  });
  it('clears paid_date when a payment is undone',()=>{
    const previous=emptySnapshot(),next=emptySnapshot();
    previous.incomes=[{id:'income',is_paid:true,paid_date:'2026-12-08'}];
    next.incomes=[{id:'income',is_paid:false}];
    expect(diffSnapshots(previous,next)['incomes']?.upsert[0]?.['paid_date']).toBeNull();
  });
  it('preserves order items and quantities across a database roundtrip',()=>{
    const rows=emptySnapshot();
    rows.orders=[{id:'order',order_number:'#1',customer_id:null,customer_name:'Cliente',total_value:50,date:'2026-12-08',delivery_date:'2026-12-10',status:'Pendente'}];
    rows.order_items=[{id:'item',order_id:'order',product_name:'Peça',origin:'manual',quantity:2}];
    expect(decodeWorkspace(rows).orders[0]?.items[0]?.quantity).toBe(2);
  });
  it('uses owner-specific theme IDs so accounts cannot share a theme row',()=>{
    const state=decodeWorkspace(emptySnapshot()),encode=createWorkspaceEncoder();
    expect(encode(state,'owner-a').site_themes[0]?.['id']).not.toBe(encode(state,'owner-b').site_themes[0]?.['id']);
    expect(encode(state,'owner-a').business_settings[0]?.['active_site_theme_id']).toBe('owner-a:default');
  });
  it('shows actual paid cashflow rather than demo totals',()=>{
    const flows=monthlyCashflow([{id:'i',description:'Venda',category:'Produtos',amount:120,date:'2026-12-08',paymentMethod:'Pix',isPaid:true},{id:'pending',description:'Pendente',category:'Produtos',amount:500,date:'2026-12-08',paymentMethod:'Pix',isPaid:false}],[],new Date('2026-12-08T00:00:00Z'));
    expect(flows.at(-1)?.entradas).toBe(120);expect(flows.at(-1)?.saidas).toBe(0);
  });
});