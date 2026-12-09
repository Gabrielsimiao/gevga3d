import { optionalField } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { SupplierSelector } from "./SupplierSelector";
import {
  PaymentMethod,
  RegisteredExpense,
  RegisteredExpensePayment,
  SupplierItem,
} from "../../types";
import { formatCurrency, getTodayISO } from "../../utils/format";

interface RegisterPaymentModalProps {
  expense: RegisteredExpense | null;
  defaultMonth?: string;
  suppliers?: SupplierItem[];
  supplierPurchaseCounts?: Record<string, number>;
  onSaveSupplier?: (data: Omit<SupplierItem, "id" | "createdAt">, editId?: string) => SupplierItem;
  onClose: () => void;
  onConfirm: (
    expenseId: string,
    payment: Omit<RegisteredExpensePayment, "id">,
    updatedReferenceAmount?: number,
  ) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  "Pix",
  "Boleto Bancário",
  "Cartão de Crédito",
  "Cartão de Débito",
  "Transferência",
  "Dinheiro",
];

export function RegisterPaymentModal({
  expense,
  defaultMonth,
  suppliers = [],
  supplierPurchaseCounts = {},
  onSaveSupplier,
  onClose,
  onConfirm,
}: RegisterPaymentModalProps) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getTodayISO);
  const [supplierId, setSupplierId] = useState("");
  const [supplier, setSupplier] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Pix");
  const [notes, setNotes] = useState("");
  const [updateReference, setUpdateReference] = useState(false);
  const [newReference, setNewReference] = useState("");

  useEffect(() => {
    if (!expense) return;
    setAmount(String(expense.lastPaidAmount || expense.referenceAmount));
    if (
      defaultMonth &&
      defaultMonth !== "todos" &&
      defaultMonth !== "ultimos-3-meses" &&
      defaultMonth !== "personalizado"
    ) {
      const today = getTodayISO();
      setDate(defaultMonth === today.slice(0, 7) ? today : `${defaultMonth}-01`);
    } else {
      setDate(getTodayISO());
    }
    const matchedSupplier = expense.supplierId
      ? suppliers.find((s) => s.id === expense.supplierId)
      : suppliers.find(
          (s) => s.name.trim().toLowerCase() === (expense.supplier || "").trim().toLowerCase(),
        );
    setSupplierId(matchedSupplier?.id || expense.supplierId || "");
    setSupplier(matchedSupplier?.name || expense.supplier || "");
    setPaymentMethod("Pix");
    setNotes("");
    setUpdateReference(false);
    setNewReference(String(expense.referenceAmount));
  }, [expense, defaultMonth, suppliers]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expense) return;
    const parsedAmount = Number(amount.replace(",", "."));
    if (!parsedAmount || parsedAmount <= 0) return;

    const refVal = updateReference
      ? Number(newReference.replace(",", ".")) || expense.referenceAmount
      : undefined;

    onConfirm(
      expense.id,
      {
        amount: parsedAmount,
        date,
        ...optionalField("supplierId", supplierId || undefined),
        ...optionalField("supplier", supplier.trim() || undefined),
        paymentMethod,
        ...optionalField("notes", notes.trim() || undefined),
      },
      refVal,
    );
    onClose();
  };

  return (
    <Modal
      open={!!expense}
      onClose={onClose}
      title="Registrar pagamento"
      subtitle={
        expense ? `${expense.name} · Gera uma nova saída financeira preservando o histórico` : ""
      }
    >
      {expense && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-500">Último valor pago</p>
              <p className="font-mono tabular-nums font-semibold text-slate-900 text-sm mt-0.5">
                {formatCurrency(expense.lastPaidAmount)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-slate-500">Valor de referência atual</p>
              <p className="font-mono tabular-nums font-medium text-slate-700 text-sm mt-0.5">
                {formatCurrency(expense.referenceAmount)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Valor efetivamente pago (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Data do pagamento
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Fornecedor (opcional)
            </label>
            {onSaveSupplier ? (
              <SupplierSelector
                suppliers={suppliers}
                supplierPurchaseCounts={supplierPurchaseCounts}
                selectedSupplierId={supplierId}
                fallbackSupplierName={supplier}
                onSelectSupplier={(id, name) => {
                  setSupplierId(id);
                  setSupplier(name);
                }}
                onSaveSupplier={onSaveSupplier}
                resetKey={expense.id}
              />
            ) : (
              <input
                type="text"
                value={supplier}
                onChange={(e) => {
                  setSupplier(e.target.value);
                  setSupplierId("");
                }}
                placeholder="Nome do fornecedor"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Forma de pagamento
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Observações</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Reajuste na fatura, compra de lote com desconto..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-2.5">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={updateReference}
                onChange={(e) => {
                  setUpdateReference(e.target.checked);
                  if (e.target.checked && amount) {
                    setNewReference(amount);
                  }
                }}
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>
                Atualizar valor de referência desta despesa (não altera os pagamentos anteriores)
              </span>
            </label>

            {updateReference && (
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Novo valor de referência (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newReference}
                  onChange={(e) => setNewReference(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}
          </div>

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
              Confirmar pagamento
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
