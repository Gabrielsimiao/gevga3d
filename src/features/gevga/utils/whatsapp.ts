import { ProductItem } from "../types";
import { formatCurrency } from "./format";

export const STOREFRONT_TEST_WHATSAPP = {
  digits: "553587216245",
  display: "(35) 8721-6245",
  isTest: false,
} as const;

export interface StorefrontOrderItem {
  product: ProductItem;
  quantity: number;
  note?: string;
  color?: string;
}

export function addStorefrontOrderItem(items: StorefrontOrderItem[], incoming: StorefrontOrderItem): StorefrontOrderItem[] {
  const index = items.findIndex(item => item.product.id === incoming.product.id
    && (item.color || "").trim() === (incoming.color || "").trim()
    && (item.note || "").trim() === (incoming.note || "").trim());
  return index < 0 ? [...items, incoming] : items.map((item, i) =>
    i === index ? { ...item, quantity: item.quantity + incoming.quantity } : item);
}

export interface StorefrontOrderDetails {
  brandName: string;
  items: StorefrontOrderItem[];
  customerName?: string;
  customerCity?: string;
  paymentMethod?: string;
  generalNotes?: string;
}

export function buildWhatsAppLink(
  message: string,
  phoneDigits: string = STOREFRONT_TEST_WHATSAPP.digits,
): string {
  const cleanDigits = phoneDigits.replace(/\D/g, "");
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export function formatCartWhatsAppMessage({
  brandName,
  items,
  customerName,
  customerCity,
  paymentMethod,
  generalNotes,
}: StorefrontOrderDetails): string {
  const store = brandName.trim() || "GEVGA 3D";
  const total = items.reduce((sum, item) => sum + item.product.salePrice * item.quantity, 0);

  const lines: string[] = [`Olá, *${store}*! Gostaria de fazer um pedido pelo site:`, ""];

  items.forEach((item, index) => {
    const subtotal = item.product.salePrice * item.quantity;
    lines.push(
      `${index + 1}. *${item.quantity}x ${item.product.name}* — ${formatCurrency(subtotal)} (${formatCurrency(item.product.salePrice)}/un)`,
    );
    if (item.color?.trim()) {
      lines.push(`   • Cor: ${item.color.trim()}`);
    }
    if (item.note?.trim()) {
      lines.push(`   • Observação: ${item.note.trim()}`);
    }
  });

  lines.push("");
  lines.push(`*Total estimado:* ${formatCurrency(total)}`);

  if (customerName?.trim()) {
    lines.push(`*Nome:* ${customerName.trim()}`);
  }
  if (customerCity?.trim()) {
    lines.push(`*Cidade/Bairro:* ${customerCity.trim()}`);
  }
  if (paymentMethod?.trim()) {
    lines.push(`*Pagamento preferido:* ${paymentMethod.trim()}`);
  }
  if (generalNotes?.trim()) {
    lines.push(`*Observações:* ${generalNotes.trim()}`);
  }

  lines.push("");
  lines.push("Aguardo a confirmação do prazo de produção e envio!");

  return lines.join("\n");
}

export function formatSingleProductWhatsAppMessage(
  brandName: string,
  product: ProductItem,
  quantity: number = 1,
  note?: string,
  color?: string,
): string {
  return formatCartWhatsAppMessage({
    brandName,
    items: [{ product, quantity, ...(note === undefined ? {} : { note }), ...(color === undefined ? {} : { color }) }],
  });
}

export function formatCustomQuoteWhatsAppMessage(brandName: string): string {
  const store = brandName.trim() || "GEVGA 3D";
  return [
    `Olá, *${store}*! Gostaria de solicitar um orçamento de impressão 3D sob medida.`,
    "",
    "• O que preciso imprimir:",
    "• Dimensões aproximadas ou arquivo STL:",
    "• Cor / material desejado:",
    "• Quantidade:",
  ].join("\n");
}
