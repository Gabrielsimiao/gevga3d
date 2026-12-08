import type { ExpenseEntry,IncomeEntry,MonthlyCashflowPoint } from '../types';
export function monthlyCashflow(incomes:IncomeEntry[],expenses:ExpenseEntry[],now:Date):MonthlyCashflowPoint[] {
  return Array.from({length:6},(_,i)=>{
    const date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-5+i,1));
    const key=date.toISOString().slice(0,7);
    const sum=(items:(IncomeEntry|ExpenseEntry)[])=>items.filter(x=>x.isPaid && (x.paidDate || x.date).startsWith(key)).reduce((total,x)=>total+x.amount,0);
    return {month:new Intl.DateTimeFormat('pt-BR',{month:'short',timeZone:'UTC'}).format(date).replace('.',''),entradas:sum(incomes),saidas:sum(expenses)};
  });
}