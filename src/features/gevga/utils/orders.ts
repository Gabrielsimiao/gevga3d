import { EffectiveOrderStatus, OrderItem } from "../types";
import { getTodayISO } from "./format";

export type DeliveryUrgency = "completed" | "overdue" | "due-soon" | "on-track";

/**
 * Computes the effective display status of an order.
 * "Atrasado" is NEVER stored manually — it is automatically derived
 * when today > deliveryDate and the order is not yet "Concluído".
 */
export function getEffectiveOrderStatus(
  order: Pick<OrderItem, "status" | "deliveryDate">,
  todayISO: string = getTodayISO(),
): EffectiveOrderStatus {
  if (order.status === "Concluído") {
    return "Concluído";
  }
  if (order.deliveryDate && todayISO > order.deliveryDate) {
    return "Atrasado";
  }
  return order.status;
}

function diffDaysISO(fromISO: string, toISO: string): number {
  const [fy, fm, fd] = fromISO.split("-").map(Number);
  const [ty, tm, td] = toISO.split("-").map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86400000);
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split("-").map(Number);
  if (!y || !m || !d) return baseISO;
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function getDeliveryInfo(
  order: Pick<OrderItem, "status" | "deliveryDate" | "completedDate">,
  todayISO: string = getTodayISO(),
): {
  urgency: DeliveryUrgency;
  label: string | null;
} {
  if (order.status === "Concluído") {
    return {
      urgency: "completed",
      label: order.completedDate
        ? `Concluído em ${order.completedDate.split("-").reverse().join("/")}`
        : null,
    };
  }

  if (!order.deliveryDate) {
    return { urgency: "on-track", label: null };
  }

  const daysLeft = diffDaysISO(todayISO, order.deliveryDate);

  if (daysLeft < 0) {
    const overdueDays = Math.abs(daysLeft);
    return {
      urgency: "overdue",
      label: overdueDays === 1 ? "Atrasado há 1 dia" : `Atrasado há ${overdueDays} dias`,
    };
  }

  if (daysLeft === 0) {
    return { urgency: "due-soon", label: "Entrega hoje" };
  }
  if (daysLeft === 1) {
    return { urgency: "due-soon", label: "Entrega amanhã" };
  }
  if (daysLeft <= 2) {
    return { urgency: "due-soon", label: `Vence em ${daysLeft} dias` };
  }

  return { urgency: "on-track", label: null };
}

export function getOrderTotalQuantity(order: Pick<OrderItem, "items">): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function formatOrderItemsSummary(order: Pick<OrderItem, "items">): string {
  if (order.items.length === 0) return "Sem produtos";
  return order.items.map((item) => `${item.quantity}x ${item.productName}`).join(" · ");
}
