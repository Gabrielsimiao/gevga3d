import { optionalField } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { SupplierItem } from "../../types";
import { findDuplicateSupplier } from "../../utils/suppliers";

interface SupplierFormModalProps {
  open: boolean;
  onClose: () => void;
  editingSupplier: SupplierItem | null;
  suppliers: SupplierItem[];
  onSaveSupplier: (data: Omit<SupplierItem, "id" | "createdAt">, editId?: string) => SupplierItem;
}

export function SupplierFormModal({
  open,
  onClose,
  editingSupplier,
  suppliers,
  onSaveSupplier,
}: SupplierFormModalProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [contactName, setContactName] = useState("");
  const [document, setDocument] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingSupplier) {
      setName(editingSupplier.name);
      setPhone(editingSupplier.phone);
      setContactName(editingSupplier.contactName || "");
      setDocument(editingSupplier.document || "");
      setEmail(editingSupplier.email || "");
      setNotes(editingSupplier.notes || "");
    } else {
      setName("");
      setPhone("");
      setContactName("");
      setDocument("");
      setEmail("");
      setNotes("");
    }
  }, [open, editingSupplier]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName || !trimmedPhone) {
      setError("Preencha o nome do fornecedor/empresa e o telefone/WhatsApp.");
      return;
    }

    const duplicate = findDuplicateSupplier(
      suppliers,
      {
        name: trimmedName,
        phone: trimmedPhone,
        ...optionalField("document", document.trim() || undefined),
      },
      editingSupplier?.id,
    );

    if (duplicate) {
      setError(`Fornecedor já cadastrado (${duplicate.name} · ${duplicate.phone}).`);
      return;
    }

    onSaveSupplier(
      {
        name: trimmedName,
        phone: trimmedPhone,
        ...optionalField("contactName", contactName.trim() || undefined),
        ...optionalField("document", document.trim() || undefined),
        ...optionalField("email", email.trim() || undefined),
        ...optionalField("notes", notes.trim() || undefined),
        status: editingSupplier?.status || "Ativo",
      },
      editingSupplier?.id,
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSupplier ? "Editar fornecedor" : "Novo fornecedor"}
      subtitle="Dados centralizados para vincular saídas financeiras e consultar o histórico de compras"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Nome do fornecedor ou empresa *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder="Ex.: 3D Lab Brasil"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Telefone / WhatsApp *
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setError("");
              }}
              placeholder="Ex.: (41) 99999-0000"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nome do contato (opcional)
            </label>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Ex.: Camila Duarte"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              CPF ou CNPJ (opcional)
            </label>
            <input
              type="text"
              value={document}
              onChange={(e) => {
                setDocument(e.target.value);
                setError("");
              }}
              placeholder="00.000.000/0001-00"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              E-mail (opcional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vendas@fornecedor.com.br"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">Observações</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Condições comerciais, prazos, observações de entrega ou atendimento..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancelar
          </Button>
          <Button
            variant="migration"
            size="migration"
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
          >
            {editingSupplier ? "Salvar alterações" : "Cadastrar fornecedor"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
