import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CustomerFormModal } from '@/features/gevga/components/finance/CustomerFormModal';
import { SupplierFormModal } from '@/features/gevga/components/finance/SupplierFormModal';
import { findDuplicateSupplier } from '@/features/gevga/utils/suppliers';
import { findDuplicateCustomer } from '@/features/gevga/utils/income-customers';
import { createWorkspaceEncoder, decodeWorkspace, emptySnapshot } from '@/features/gevga/persistence';

const customer = { id: 'customer', name: 'Ana', phone: '11999999999', createdAt: '2026-12-14' };
const supplier = { id: 'supplier', name: 'Fornecedor', phone: '11999999999', status: 'Ativo' as const, createdAt: '2026-12-14' };
afterEach(cleanup);
describe('optional customer and supplier phones', () => {
  for (const editing of [false, true]) {
    it(`saves a customer without phone when ${editing ? 'editing' : 'creating'}`, () => {
      const save = vi.fn(data => ({...customer, ...data}));
      render(<CustomerFormModal open editingCustomer={editing ? customer : null} customers={[]} onClose={vi.fn()} onSaveCustomer={save} onSaved={vi.fn()} />);
      fireEvent.change(screen.getByLabelText('Nome do cliente'), {target: {value: 'Ana'}});
      fireEvent.change(screen.getByLabelText('Telefone / WhatsApp (opcional)'), {target: {value: ''}});
      fireEvent.click(screen.getByRole('button', {name: editing ? 'Salvar alterações' : 'Cadastrar cliente'}));
      expect(save).toHaveBeenCalledWith(expect.objectContaining({name: 'Ana', phone: ''}), editing ? customer.id : undefined);
    });
    it(`saves a supplier without phone when ${editing ? 'editing' : 'creating'}`, () => {
      const save = vi.fn(data => ({...supplier, ...data}));
      render(<SupplierFormModal open editingSupplier={editing ? supplier : null} suppliers={[]} onClose={vi.fn()} onSaveSupplier={save} />);
      fireEvent.change(screen.getByPlaceholderText('Ex.: 3D Lab Brasil'), {target: {value: 'Fornecedor'}});
      fireEvent.change(screen.getByPlaceholderText('Ex.: (41) 99999-0000'), {target: {value: ''}});
      fireEvent.click(screen.getByRole('button', {name: editing ? 'Salvar alterações' : 'Cadastrar fornecedor'}));
      expect(save).toHaveBeenCalledWith(expect.objectContaining({name: 'Fornecedor', phone: ''}), editing ? supplier.id : undefined);
    });
  }
  it('still rejects a blank customer name', () => {
    const save = vi.fn();
    render(<CustomerFormModal open editingCustomer={null} customers={[]} onClose={vi.fn()} onSaveCustomer={save} onSaved={vi.fn()} />);
    fireEvent.submit(screen.getByRole('button', {name: 'Cadastrar cliente'}).closest('form')!);
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Preencha o nome do cliente.');
  });
  it('still rejects a blank supplier name', () => {
    const save = vi.fn();
    render(<SupplierFormModal open editingSupplier={null} suppliers={[]} onClose={vi.fn()} onSaveSupplier={save} />);
    fireEvent.submit(screen.getByRole('button', {name: 'Cadastrar fornecedor'}).closest('form')!);
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByText('Preencha o nome do fornecedor/empresa.')).toBeVisible();
  });
  it('does not treat different contacts with empty phones as duplicates', () => {
    expect(findDuplicateCustomer([{...customer, phone: ''}], 'Outro', '')).toBeUndefined();
    expect(findDuplicateSupplier([{...supplier, phone: ''}], {name: 'Outro', phone: ''})).toBeNull();
  });
  it('preserves empty phones through persistence encoding and decoding', () => {
    const state = decodeWorkspace(emptySnapshot());
    state.customers = [{...customer, phone: ''}]; state.suppliers = [{...supplier, phone: ''}];
    const restored = decodeWorkspace(createWorkspaceEncoder()(state, 'owner'));
    expect(restored.customers[0]?.phone).toBe(''); expect(restored.suppliers[0]?.phone).toBe('');
  });
});
