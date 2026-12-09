import type { ExpenseEntry, OrderItem, PeriodFilter } from '../types';

export function monthKey(now: Date, offset = 0) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1)).toISOString().slice(0, 7);
}

export function matchesPeriod(date: string, period: PeriodFilter, now: Date, start = '', end = '') {
  if (period === 'este-mes') return date.startsWith(monthKey(now));
  if (period === 'mes-anterior') return date.startsWith(monthKey(now, -1));
  if (period === 'ultimos-3-meses') return date >= `${monthKey(now, -2)}-01` && date < `${monthKey(now, 1)}-01`;
  return date >= start && date <= end;
}

export function expenseSummary(expenses: ExpenseEntry[], now: Date, months: number) {
  const totals = new Map<string, number>();
  let total = 0;
  for (const expense of expenses) {
    const date = expense.paidDate || expense.date;
    if (!expense.isPaid || date < `${monthKey(now, 1 - months)}-01` || date >= `${monthKey(now, 1)}-01`) continue;
    totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.amount);
    total += expense.amount;
  }
  return Array.from(totals, ([category, amount]) => ({ category, amount, share: total > 0 ? amount / total * 100 : 0 })).sort((a, b) => b.amount - a.amount);
}

// Orders record an overall price, not historical line prices/costs. Rank only recorded units.
export function soldProducts(orders: OrderItem[], now: Date, months: number) {
  const totals = new Map<string, { id: string; name: string; unitsSold: number }>();
  for (const order of orders) {
    const date = order.completedDate || order.date;
    if (order.status !== 'Concluído' || date < `${monthKey(now, 1 - months)}-01` || date >= `${monthKey(now, 1)}-01`) continue;
    for (const item of order.items) {
      const id = item.productId || `manual:${item.productName}`;
      const current = totals.get(id);
      totals.set(id, { id, name: item.productName, unitsSold: (current?.unitsSold ?? 0) + item.quantity });
    }
  }
  return [...totals.values()].sort((a, b) => b.unitsSold - a.unitsSold || a.name.localeCompare(b.name)).slice(0, 5);
}