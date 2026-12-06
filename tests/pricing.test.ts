import { describe, expect, it } from 'vitest';
import { cartTotal, lineUnitPrice, type CartItem } from '../src/lib/cart';
import { priceOrder, type VariantForOrder } from '../src/lib/orders';
import { formatPriceTiersText, parsePriceTiersText, unitPriceFor } from '../src/lib/pricing';

const tiers = [
  { quantity: 1, unitPrice: 80000 },
  { quantity: 3, unitPrice: 74500 },
  { quantity: 6, unitPrice: 72500 },
];

describe('unitPriceFor', () => {
  it('uses the highest tier reached', () => {
    expect(unitPriceFor(80000, tiers, 1)).toBe(80000);
    expect(unitPriceFor(80000, tiers, 2)).toBe(80000);
    expect(unitPriceFor(80000, tiers, 3)).toBe(74500);
    expect(unitPriceFor(80000, tiers, 20)).toBe(72500);
  });

  it('falls back to the normal price without tiers', () => {
    expect(unitPriceFor(50000, [], 10)).toBe(50000);
  });
});

describe('price tiers count every color of the same product', () => {
  const line = (variantId: number, qty: number): CartItem => ({
    variantId,
    slug: 'k-505',
    title: 'K-505',
    color: `Color ${variantId}`,
    price: 80000,
    priceTiers: tiers,
    image: '',
    qty,
    maxStock: 50,
  });

  it('in the cart', () => {
    const cart = [line(1, 2), line(2, 1)];
    expect(lineUnitPrice(cart, cart[0])).toBe(74500);
    expect(cartTotal(cart)).toBe(74500 * 3);
  });

  it('in the order the server saves', () => {
    const variant = (variantId: number): VariantForOrder => ({
      variantId,
      productId: 1,
      title: 'K-505',
      colorName: `Color ${variantId}`,
      price: 80000,
      priceTiers: tiers,
      stock: 10,
      isActive: true,
    });
    const result = priceOrder(
      [
        { variantId: 1, qty: 2 },
        { variantId: 2, qty: 1 },
      ],
      [variant(1), variant(2)],
    );
    expect(result).toMatchObject({ ok: true, total: 74500 * 3 });
  });
});

describe('price tiers text in the admin', () => {
  it('reads one tier per line in friendly formats', () => {
    expect(parsePriceTiersText('3 = 74500\n6: 72.500\n\n12 71,000')).toEqual({
      tiers: [
        { quantity: 3, unitPrice: 74500 },
        { quantity: 6, unitPrice: 72500 },
        { quantity: 12, unitPrice: 71000 },
      ],
      invalidLines: [],
    });
  });

  it('reports lines it cannot read', () => {
    expect(parsePriceTiersText('tres = 70000').invalidLines).toEqual(['tres = 70000']);
  });

  it('writes tiers back as text', () => {
    expect(formatPriceTiersText([{ quantity: 3, unitPrice: 74500 }])).toBe('3 = 74500');
  });
});
