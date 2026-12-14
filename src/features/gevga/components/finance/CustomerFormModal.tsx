import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Modal } from '../ui/Modal';
import type { CustomerItem } from '../../types';
import { findDuplicateCustomer } from '../../utils/income-customers';
import { optionalField } from '../../utils/optional';

export type SaveCustomer = (data: Omit<CustomerItem, 'id' | 'createdAt'>, editId?: string) => CustomerItem;
interface Props {
  open: boolean;
  editingCustomer: CustomerItem | null;
  customers: CustomerItem[];
  onClose: () => void;
  onSaveCustomer: SaveCustomer;
  onSaved: (customer: CustomerItem) => void;
}
const inputClass = 'w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600';
export function CustomerFormModal({ open, editingCustomer, customers, onClose, onSaveCustomer, onSaved }: Props) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!open) return;
    setName(editingCustomer?.name ?? ''); setPhone(editingCustomer?.phone ?? '');
    setNotes(editingCustomer?.notes ?? ''); setError('');
  }, [open, editingCustomer]);
  return <Modal open={open} onClose={onClose} title={editingCustomer ? 'Editar cliente' : 'Novo cliente'} subtitle="Cadastro compartilhado com Pedidos e Entradas">
    <form className="space-y-4" onSubmit={event => {
      event.preventDefault();
      if (!name.trim() || !phone.trim()) { setError('Preencha nome e telefone/WhatsApp.'); return; }
      const duplicate = findDuplicateCustomer(customers, name, phone, editingCustomer?.id);
      if (duplicate) { setError(`Cliente já cadastrado (${duplicate.name} · ${duplicate.phone}).`); return; }
      const saved = onSaveCustomer({ name: name.trim(), phone: phone.trim(), ...optionalField('notes', notes.trim() || undefined) }, editingCustomer?.id);
      onSaved(saved); onClose();
    }}>
      <div><label htmlFor="finance-customer-name" className="block text-xs font-medium mb-1.5">Nome do cliente</label>
        <input id="finance-customer-name" required value={name} onChange={e => setName(e.target.value)} className={inputClass} /></div>
      <div><label htmlFor="finance-customer-phone" className="block text-xs font-medium mb-1.5">Telefone / WhatsApp</label>
        <input id="finance-customer-phone" required type="tel" value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} /></div>
      <div><label htmlFor="finance-customer-notes" className="block text-xs font-medium mb-1.5">Observações do cliente</label>
        <textarea id="finance-customer-notes" value={notes} onChange={e => setNotes(e.target.value)} className={inputClass} rows={2} /></div>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="migration" size="migration" onClick={onClose} className="min-h-[44px] px-4 rounded-xl border">Cancelar</Button>
        <Button type="submit" variant="migration" size="migration" className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white">{editingCustomer ? 'Salvar alterações' : 'Cadastrar cliente'}</Button>
      </div>
    </form>
  </Modal>;
}
