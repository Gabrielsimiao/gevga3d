import type { CustomerItem, IncomeEntry } from '../types';

export function renameCustomerIncomes(incomes: IncomeEntry[], customerId: string, name: string) {
  return incomes.map(entry => entry.customerId === customerId ? { ...entry, customerName: name } : entry);
}

export function customerIncomeSummary(incomes: IncomeEntry[], customerId: string) {
  const entries = incomes.filter(entry => entry.customerId === customerId)
    .sort((a, b) => b.date.localeCompare(a.date));
  let received = 0, pending = 0;
  for (const entry of entries) {
    if (entry.isPaid) received += entry.amount;
    else pending += entry.amount;
  }
  return { entries, received, pending, total: received + pending };
}

export function findDuplicateCustomer(customers: CustomerItem[], name: string, phone: string, editId?: string) {
  const normalizedName = name.trim().toLowerCase();
  const digits = phone.replace(/\D/g, '');
  return customers.find(customer => customer.id !== editId && (
    customer.name.trim().toLowerCase() === normalizedName ||
    (digits.length >= 8 && customer.phone.replace(/\D/g, '') === digits)
  ));
}
