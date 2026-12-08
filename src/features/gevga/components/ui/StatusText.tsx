import { AlertCircle, AlertTriangle, CheckCircle2, Clock, Hammer, PauseCircle } from "lucide-react";
import { EffectiveOrderStatus, ProductStatus } from "../../types";

export function OrderStatusLabel({ status }: { status: EffectiveOrderStatus }) {
  switch (status) {
    case "Pendente":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Pendente</span>
        </span>
      );
    case "Em produção":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
          <Hammer className="w-3.5 h-3.5 shrink-0" />
          <span>Em produção</span>
        </span>
      );
    case "Atrasado":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>Atrasado</span>
        </span>
      );
    case "Concluído":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Concluído</span>
        </span>
      );
  }
}

export function ActiveStatusLabel({
  status,
}: {
  status: "Ativa" | "Inativa" | "Arquivada" | ProductStatus;
}) {
  if (status === "Ativa" || status === "Ativo") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{status}</span>
      </span>
    );
  }
  if (status === "Sob encomenda") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Sob encomenda</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
      <PauseCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}
