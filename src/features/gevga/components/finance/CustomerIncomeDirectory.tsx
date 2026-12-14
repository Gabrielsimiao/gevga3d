import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { CustomerItem, IncomeEntry } from '../../types';
import { customerIncomeSummary } from '../../utils/income-customers';
import { formatCurrency, formatDateBR } from '../../utils/format';
interface Props {
  customers: CustomerItem[]; incomes: IncomeEntry[]; selectedId: string | null;
  onSelect: (id: string | null) => void; onCreate: () => void;
  onEditCustomer: (customer: CustomerItem) => void; onNewIncome: (customer: CustomerItem) => void;
  onEditIncome: (income: IncomeEntry) => void; onDeleteIncome: (income: IncomeEntry) => void;
  onTogglePaid: (id: string) => void;
}
const action = 'min-h-[44px] px-3 py-2 rounded-xl border text-sm font-medium cursor-pointer';
export function CustomerIncomeDirectory({ customers, incomes, selectedId, onSelect, onCreate, onEditCustomer, onNewIncome, onEditIncome, onDeleteIncome, onTogglePaid }: Props) {
  const [query, setQuery] = useState('');
  const summaries = useMemo(() => {
    const grouped = new Map<string, IncomeEntry[]>();
    for (const entry of incomes) {
      if (!entry.customerId) continue;
      const rows = grouped.get(entry.customerId) ?? []; rows.push(entry); grouped.set(entry.customerId, rows);
    }
    return new Map(customers.map(customer => [customer.id, customerIncomeSummary(grouped.get(customer.id) ?? [], customer.id)]));
  }, [customers, incomes]);
  const customer = customers.find(item => item.id === selectedId);
  const summary = customer ? summaries.get(customer.id) : undefined;
  if (customer && summary) return <section className="space-y-4">
    <div className="surface-card rounded-xl border p-4 space-y-3">
      <Button type="button" variant="migration" size="migration" onClick={() => onSelect(null)} className={action}>Voltar aos clientes</Button>
      <h2 className="text-xl font-semibold">{customer.name}</h2>
      <p className="text-sm text-slate-500">{customer.phone} · Cliente desde {formatDateBR(customer.createdAt)}</p>
      {customer.notes && <p className="text-sm text-slate-500">{customer.notes}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="migration" size="migration" onClick={() => onNewIncome(customer)} className={`${action} bg-blue-600 text-white`}>Nova entrada para este cliente</Button>
        <Button type="button" variant="migration" size="migration" onClick={() => onEditCustomer(customer)} className={action}>Editar dados</Button>
      </div>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {([['Total de entradas', summary.total], ['Recebido', summary.received], ['Pendente', summary.pending]] as const).map(([label, value]) =>
        <div key={label} className="surface-kpi rounded-xl p-4"><p className="text-xs text-slate-500">{label}</p><p className="text-xl font-bold font-mono mt-2">{formatCurrency(value)}</p></div>)}
    </div>
    <div className="surface-card rounded-xl border p-4 space-y-3">
      <h3 className="font-semibold">Histórico de entradas e recebimentos</h3>
      {summary.entries.length === 0 && <p className="text-sm text-slate-500">Nenhuma entrada vinculada a este cliente.</p>}
      {summary.entries.map(entry => <article key={entry.id} className="border-t pt-3 space-y-2">
        <div className="flex justify-between gap-3"><p className="font-medium min-w-0">{entry.description}</p><p className="font-mono shrink-0">{formatCurrency(entry.amount)}</p></div>
        <p className="text-xs text-slate-500">{formatDateBR(entry.date)} · {entry.category} · {entry.paymentMethod}</p>
        <p className={`text-xs ${entry.isPaid ? 'text-emerald-700' : 'text-amber-700'}`}>{entry.isPaid ? `Recebido em ${formatDateBR(entry.paidDate || entry.date)}` : 'Pagamento pendente'}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="migration" size="migration" onClick={() => onTogglePaid(entry.id)} className={action}>{entry.isPaid ? 'Marcar pendente' : 'Marcar recebido'}</Button>
          <Button type="button" variant="migration" size="migration" onClick={() => onEditIncome(entry)} className={action} aria-label={`Editar ${entry.description}`}>Editar</Button>
          <Button type="button" variant="migration" size="migration" onClick={() => onDeleteIncome(entry)} className={`${action} text-rose-600`} aria-label={`Excluir ${entry.description}`}>Excluir</Button>
        </div>
      </article>)}
    </div>
  </section>;
  const filtered = customers.filter(item => `${item.name} ${item.phone}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  return <section className="space-y-3">
    <div className="surface-card rounded-xl border p-4 flex flex-wrap gap-3">
      <input aria-label="Pesquisar clientes" placeholder="Pesquisar clientes por nome ou telefone..." value={query} onChange={e => setQuery(e.target.value)} className="min-w-0 flex-1 min-h-[44px] px-3 rounded-xl border text-sm" />
      <Button type="button" variant="migration" size="migration" onClick={onCreate} className={`${action} bg-blue-600 text-white`}>Novo cliente</Button>
    </div>
    {filtered.length === 0 && <p className="surface-card rounded-xl p-4 text-sm text-slate-500">Nenhum cliente encontrado.</p>}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      {filtered.map(item => <article key={item.id} className="surface-card rounded-xl border p-4 space-y-3">
        <h3 className="font-semibold">{item.name}</h3><p className="text-xs text-slate-500">{item.phone}</p>
        <p className="text-sm">{summaries.get(item.id)?.entries.length ?? 0} entrada(s) · Recebido: {formatCurrency(summaries.get(item.id)?.received ?? 0)} · Pendente: {formatCurrency(summaries.get(item.id)?.pending ?? 0)}</p>
        <Button type="button" variant="migration" size="migration" onClick={() => onSelect(item.id)} className={action} aria-label={`Ver perfil de ${item.name}`}>Ver perfil</Button>
      </article>)}
    </div>
  </section>;
}
