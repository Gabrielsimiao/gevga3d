import { SupplierItem } from "../types";

export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function findDuplicateSupplier(
  suppliers: SupplierItem[],
  candidate: {
    name: string;
    phone: string;
    document?: string;
  },
  excludeId?: string,
): SupplierItem | null {
  const normName = candidate.name.trim().toLowerCase();
  const normPhone = normalizeDigits(candidate.phone);
  const normDoc = normalizeDigits(candidate.document || "");

  return (
    suppliers.find((s) => {
      if (excludeId && s.id === excludeId) return false;
      if (normName && s.name.trim().toLowerCase() === normName) {
        return true;
      }
      if (normDoc.length >= 11 && normalizeDigits(s.document || "") === normDoc) {
        return true;
      }
      if (normPhone.length >= 8 && normalizeDigits(s.phone) === normPhone) {
        return true;
      }
      return false;
    }) || null
  );
}
