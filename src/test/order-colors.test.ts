import { describe, expect, it } from 'vitest';
import { addStorefrontOrderItem, buildWhatsAppLink, formatCartWhatsAppMessage, formatSingleProductWhatsAppMessage } from '@/features/gevga/utils/whatsapp';
import { INITIAL_PRODUCTS } from '@/features/gevga/data/mockData';

const product = INITIAL_PRODUCTS[0];
if (!product) throw new Error('Missing test product');

describe('order color selection', () => {
  it('includes the chosen color and separate notes in the direct WhatsApp message', () => {
    const message = formatSingleProductWhatsAppMessage('GEVGA 3D', product, 2, 'Encaixe 20mm', 'Azul');
    expect(new URL(buildWhatsAppLink(message)).searchParams.get('text')).toContain('• Cor: Azul');
    expect(message).toContain('• Observação: Encaixe 20mm');
  });
  it('keeps different colors separate and includes each in bag checkout', () => {
    const items = addStorefrontOrderItem([{product, quantity: 1, color: 'Preto'}], {product, quantity: 2, color: 'Branco'});
    expect(items).toHaveLength(2);
    const message = formatCartWhatsAppMessage({brandName: 'GEVGA 3D', items});
    expect(message).toContain('• Cor: Preto');
    expect(message).toContain('• Cor: Branco');
    expect(message).toContain(`2x ${product.name}`);
  });
  it('combines identical product, color and notes quantities', () => {
    const items = addStorefrontOrderItem([{product, quantity: 1, color: 'Preto', note: '20mm'}], {product, quantity: 2, color: 'Preto', note: '20mm'});
    expect(items).toHaveLength(1);
    expect(items[0]?.quantity).toBe(3);
  });
  it('preserves separate notes for the same color', () => {
    expect(addStorefrontOrderItem([{product, quantity: 1, color: 'Preto', note: '20mm'}], {product, quantity: 1, color: 'Preto', note: '30mm'})).toHaveLength(2);
  });
  it('does not invent a color for products without a selection', () => {
    expect(formatSingleProductWhatsAppMessage('GEVGA 3D', product)).not.toContain('• Cor:');
  });
});
