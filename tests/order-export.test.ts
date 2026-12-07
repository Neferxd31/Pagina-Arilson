import { describe, expect, it } from 'vitest';
import type { Order } from '../src/lib/db';
import { ordersToCsv } from '../src/lib/order-export';

const order: Order = {
  id: 7,
  customerName: '=HYPERLINK("http://malo")',
  city: 'Cúcuta',
  address: 'Calle 10; casa "azul"',
  notes: '',
  items: [
    { variantId: 1, title: 'Audífonos', color: 'Negro', qty: 2, unitPrice: 50000, subtotal: 100000 },
    { variantId: 2, title: 'Cable', color: 'Único', qty: 1, unitPrice: 30000, subtotal: 30000 },
  ],
  total: 130000,
  status: 'confirmed',
  createdAt: '2026-12-06T19:30:00Z',
};

describe('ordersToCsv', () => {
  const csv = ordersToCsv([order]);
  const rows = csv.replace('\uFEFF', '').trim().split('\r\n');

  it('starts with the UTF-8 mark so Excel shows accents', () => {
    expect(csv.startsWith('\uFEFF')).toBe(true);
  });

  it('writes one row per product with the order data', () => {
    expect(rows).toHaveLength(3);
    expect(rows[1]).toContain('EC-0007;2026-12-06 14:30;Confirmado;');
    expect(rows[1].endsWith('Audífonos;Negro;2;50000;100000;130000')).toBe(true);
  });

  it('quotes separators and neutralizes formulas typed by customers', () => {
    expect(rows[1]).toContain(`"'=HYPERLINK(""http://malo"")"`);
    expect(rows[1]).toContain('"Calle 10; casa ""azul"""');
  });
});
