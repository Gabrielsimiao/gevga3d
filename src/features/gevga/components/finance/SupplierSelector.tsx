import { optionalField } from "@/features/gevga/utils/optional";
import { Button } from "@/components/ui/button";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Building2, Plus, Search, X } from "lucide-react";
import { SupplierItem } from "../../types";
import { findDuplicateSupplier, normalizeDigits } from "../../utils/suppliers";

interface SupplierSelectorProps {
  suppliers: SupplierItem[];
  supplierPurchaseCounts: Record<string, number>;
  selectedSupplierId: string;
  fallbackSupplierName?: string;
  onSelectSupplier: (supplierId: string, supplierName: string) => void;
  onSaveSupplier: (data: Omit<SupplierItem, "id" | "createdAt">, editId?: string) => SupplierItem;
  resetKey?: string | number;
}

export function SupplierSelector({
  suppliers,
  supplierPurchaseCounts,
  selectedSupplierId,
  fallbackSupplierName,
  onSelectSupplier,
  onSaveSupplier,
  resetKey,
}: SupplierSelectorProps) {
  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [creatingNew, setCreatingNew] = useState(false);

  // Quick-create inline state
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newContactName, setNewContactName] = useState("");
  const [newDocument, setNewDocument] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [inlineError, setInlineError] = useState("");
  const [duplicateMatch, setDuplicateMatch] = useState<SupplierItem | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery("");
    setDropdownOpen(false);
    setCreatingNew(false);
    setNewName("");
    setNewPhone("");
    setNewContactName("");
    setNewDocument("");
    setNewEmail("");
    setNewNotes("");
    setInlineError("");
    setDuplicateMatch(null);
  }, [resetKey]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedSupplier = useMemo(
    () => suppliers.find((s) => s.id === selectedSupplierId) || null,
    [suppliers, selectedSupplierId],
  );

  const activeSuppliers = useMemo(
    () =>
      suppliers.filter((s) => s.status === "Ativo").sort((a, b) => a.name.localeCompare(b.name)),
    [suppliers],
  );

  const matchingSuppliers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = normalizeDigits(query);
    if (!q) return activeSuppliers.slice(0, 8);
    return activeSuppliers.filter((s) => {
      const sPhoneDigits = normalizeDigits(s.phone);
      const sDocDigits = normalizeDigits(s.document || "");
      return (
        s.name.toLowerCase().includes(q) ||
        (s.contactName || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        (digits.length >= 2 && (sPhoneDigits.includes(digits) || sDocDigits.includes(digits)))
      );
    });
  }, [activeSuppliers, query]);

  const handleStartNewSupplier = () => {
    setCreatingNew(true);
    setDropdownOpen(false);
    setInlineError("");
    setDuplicateMatch(null);
    setNewName(query.trim());
    setNewPhone("");
    setNewContactName("");
    setNewDocument("");
    setNewEmail("");
    setNewNotes("");
  };

  const handleConfirmNewSupplier = () => {
    const trimmedName = newName.trim();
    const trimmedPhone = newPhone.trim();

    if (!trimmedName || !trimmedPhone) {
      setInlineError("Informe pelo menos o nome do fornecedor e o telefone/WhatsApp.");
      setDuplicateMatch(null);
      return;
    }

    const duplicate = findDuplicateSupplier(suppliers, {
      name: trimmedName,
      phone: trimmedPhone,
      ...optionalField("document", newDocument.trim() || undefined),
    });

    if (duplicate) {
      setDuplicateMatch(duplicate);
      setInlineError(
        duplicate.status === "Inativo"
          ? `Já existe um fornecedor inativo com estes dados (${duplicate.name}).`
          : `Fornecedor já cadastrado (${duplicate.name} · ${duplicate.phone}).`,
      );
      return;
    }

    const created = onSaveSupplier({
      name: trimmedName,
      phone: trimmedPhone,
      ...optionalField("contactName", newContactName.trim() || undefined),
      ...optionalField("document", newDocument.trim() || undefined),
      ...optionalField("email", newEmail.trim() || undefined),
      ...optionalField("notes", newNotes.trim() || undefined),
      status: "Ativo",
    });

    onSelectSupplier(created.id, created.name);
    setCreatingNew(false);
    setQuery("");
    setInlineError("");
    setDuplicateMatch(null);
  };

  if (selectedSupplier) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/50 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {selectedSupplier.name}
              </p>
              {selectedSupplier.status === "Inativo" && (
                <span className="text-[11px] font-medium text-amber-700">(Inativo)</span>
              )}
            </div>
            <p className="text-xs text-slate-600 font-mono tabular-nums truncate">
              {selectedSupplier.phone}
              {selectedSupplier.contactName ? ` · Contato: ${selectedSupplier.contactName}` : ""}
              {selectedSupplier.document ? ` · ${selectedSupplier.document}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => {
                onSelectSupplier("", "");
                setQuery("");
                setDropdownOpen(true);
              }}
              className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Trocar
            </Button>
            <Button
              variant="migration"
              size="migration"
              type="button"
              onClick={() => onSelectSupplier("", "")}
              aria-label="Remover fornecedor desta saída"
              title="Sem fornecedor"
              className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!selectedSupplierId && fallbackSupplierName?.trim() && !dropdownOpen && !creatingNew) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900 truncate">{fallbackSupplierName}</p>
          <p className="text-[11px] text-slate-500">
            Nome informado sem vínculo com cadastro de fornecedor
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => {
              setQuery(fallbackSupplierName);
              setDropdownOpen(true);
            }}
            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Vincular
          </Button>
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => onSelectSupplier("", "")}
            aria-label="Limpar fornecedor"
            className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    );
  }

  if (creatingNew) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-blue-600" />
            Novo fornecedor
          </span>
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => {
              setCreatingNew(false);
              setInlineError("");
              setDuplicateMatch(null);
            }}
            className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Voltar à busca
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Nome do fornecedor ou empresa *
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setInlineError("");
                setDuplicateMatch(null);
              }}
              placeholder="Ex.: 3D Lab Brasil"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Telefone / WhatsApp *
            </label>
            <input
              type="text"
              value={newPhone}
              onChange={(e) => {
                setNewPhone(e.target.value);
                setInlineError("");
                setDuplicateMatch(null);
              }}
              placeholder="Ex.: (41) 99999-0000"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Nome do contato (opcional)
            </label>
            <input
              type="text"
              value={newContactName}
              onChange={(e) => setNewContactName(e.target.value)}
              placeholder="Ex.: Camila Duarte"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              CPF ou CNPJ (opcional)
            </label>
            <input
              type="text"
              value={newDocument}
              onChange={(e) => {
                setNewDocument(e.target.value);
                setInlineError("");
                setDuplicateMatch(null);
              }}
              placeholder="00.000.000/0001-00"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              E-mail (opcional)
            </label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="contato@fornecedor.com.br"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Observações (opcional)
            </label>
            <input
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Condições de pagamento, prazo de entrega, catálogo..."
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {inlineError && (
          <div className="space-y-1.5">
            <p className="text-xs text-rose-600 font-medium">{inlineError}</p>
            {duplicateMatch && duplicateMatch.status === "Ativo" && (
              <Button
                variant="migration"
                size="migration"
                type="button"
                onClick={() => {
                  onSelectSupplier(duplicateMatch.id, duplicateMatch.name);
                  setCreatingNew(false);
                  setInlineError("");
                  setDuplicateMatch(null);
                }}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Selecionar {duplicateMatch.name}
              </Button>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => {
              setCreatingNew(false);
              setInlineError("");
              setDuplicateMatch(null);
            }}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancelar
          </Button>
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={handleConfirmNewSupplier}
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Cadastrar e selecionar</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setDropdownOpen(true);
          }}
          placeholder="Pesquisar fornecedor pelo nome, contato ou telefone (opcional)..."
          className="w-full min-h-[44px] pl-10 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        {query && (
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={() => {
              setQuery("");
              setDropdownOpen(true);
            }}
            aria-label="Limpar busca de fornecedor"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      {dropdownOpen && (
        <div className="mt-1.5 rounded-xl border border-slate-200 bg-white shadow-md overflow-hidden divide-y divide-slate-100 max-h-60 overflow-y-auto">
          <Button
            variant="migration"
            size="migration"
            type="button"
            onClick={handleStartNewSupplier}
            className="sticky top-0 z-10 w-full text-left px-3.5 py-2.5 bg-blue-50/95 hover:bg-blue-100/90 text-blue-700 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer backdrop-blur-xs"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>
              {query.trim() ? `+ Novo fornecedor "${query.trim()}"` : "+ Novo fornecedor"}
            </span>
          </Button>

          {matchingSuppliers.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-slate-500">
              Nenhum fornecedor ativo encontrado. Clique acima para cadastrar ou deixe em branco.
            </div>
          ) : (
            matchingSuppliers.map((s) => (
              <Button
                variant="migration"
                size="migration"
                key={s.id}
                type="button"
                onClick={() => {
                  onSelectSupplier(s.id, s.name);
                  setQuery("");
                  setDropdownOpen(false);
                }}
                className="w-full text-left px-3.5 py-2.5 hover:bg-blue-50/60 flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{s.name}</p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums truncate">
                    {s.phone}
                    {s.contactName ? ` · ${s.contactName}` : ""}
                  </p>
                </div>
                <span className="text-xs text-slate-400 shrink-0 tabular-nums">
                  {supplierPurchaseCounts[s.id] || 0} saída(s)
                </span>
              </Button>
            ))
          )}
        </div>
      )}

      {!dropdownOpen && (
        <Button
          variant="migration"
          size="migration"
          type="button"
          onClick={handleStartNewSupplier}
          className="mt-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>+ Novo fornecedor</span>
        </Button>
      )}
    </div>
  );
}
