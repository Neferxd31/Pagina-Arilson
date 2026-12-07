import { asSource, readInteger, readText } from './fields';
import { quantityByProduct, unitPriceFor, type PriceTier } from './pricing';

export interface OrderRequestItem {
  variantId: number;
  qty: number;
}

export interface Customer {
  name: string;
  city: string;
  address: string;
  notes: string;
}

export interface VariantForOrder {
  variantId: number;
  productId: number;
  title: string;
  colorName: string;
  price: number;
  priceTiers: PriceTier[];
  stock: number;
  isActive: boolean;
}

export interface OrderLine {
  variantId: number;
  title: string;
  color: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

export type OrderStatus = 'pending' | 'confirmed' | 'cancelled';

type Result<T> = ({ ok: true } & T) | { ok: false; errors: string[] };

const MAX_LINES = 50;
export const MAX_ORDER_QUANTITY = 999;

export function parseOrderRequest(body: unknown): Result<{ items: OrderRequestItem[]; customer: Customer }> {
  const source = asSource(body);
  const errors: string[] = [];

  const customerSource = asSource(source.customer);
  const customer: Customer = {
    name: readText(customerSource, 'name', 'el nombre', { max: 80, required: true }, errors),
    city: readText(customerSource, 'city', 'la ciudad', { max: 60, required: true }, errors),
    address: readText(customerSource, 'address', 'la dirección', { max: 160, required: true }, errors),
    notes: readText(customerSource, 'notes', 'las notas', { max: 300 }, errors),
  };
  // Ley 1581 de 2012: sin autorización del cliente no se pueden guardar sus datos
  if (source.acceptsPrivacy !== true) errors.push('Debes autorizar el tratamiento de tus datos personales para hacer el pedido.');

  const parsed = parseOrderItems(source.items);
  if (!parsed.ok) errors.push(...parsed.errors);
  if (errors.length > 0 || !parsed.ok) return { ok: false, errors: [...new Set(errors)] };
  return { ok: true, items: parsed.items, customer };
}

export function parseOrderItems(body: unknown): Result<{ items: OrderRequestItem[] }> {
  const errors: string[] = [];
  const rawItems = Array.isArray(body) ? body : [];
  if (rawItems.length === 0) errors.push('El carrito está vacío.');
  if (rawItems.length > MAX_LINES) errors.push(`El pedido no puede tener más de ${MAX_LINES} productos distintos.`);

  const quantities = new Map<number, number>();
  for (const rawItem of rawItems.slice(0, MAX_LINES)) {
    const itemSource = asSource(rawItem);
    const variantId = readInteger(itemSource, 'variantId', 'el producto', { min: 1, max: Number.MAX_SAFE_INTEGER }, errors);
    const qty = readInteger(itemSource, 'qty', 'la cantidad', { min: 1, max: MAX_ORDER_QUANTITY }, errors);
    const totalQty = (quantities.get(variantId) ?? 0) + qty;
    if (totalQty > MAX_ORDER_QUANTITY) errors.push(`El máximo por producto es de ${MAX_ORDER_QUANTITY} unidades.`);
    quantities.set(variantId, totalQty);
  }

  if (errors.length > 0) return { ok: false, errors: [...new Set(errors)] };

  const items = [...quantities].map(([variantId, qty]) => ({ variantId, qty }));
  return { ok: true, items };
}

// El precio siempre sale de la base de datos; el carrito del navegador solo aporta cantidades.
// Los precios por cantidad cuentan todas las unidades del mismo producto, sin importar el color
export function priceOrder(items: OrderRequestItem[], variants: VariantForOrder[]): Result<{ lines: OrderLine[]; total: number }> {
  const byId = new Map(variants.map((variant) => [variant.variantId, variant]));
  const productQty = quantityByProduct(
    items.filter((item) => byId.has(item.variantId)),
    (item) => byId.get(item.variantId)!.productId,
    (item) => item.qty,
  );
  const errors: string[] = [];
  const lines: OrderLine[] = [];

  for (const item of items) {
    const variant = byId.get(item.variantId);
    if (!variant || !variant.isActive) {
      errors.push('Uno de los productos ya no está disponible. Retíralo del carrito.');
      continue;
    }
    if (item.qty > variant.stock) {
      const available = variant.stock === 0 ? 'está agotado' : `solo quedan ${variant.stock}`;
      errors.push(`${variant.title} (${variant.colorName}): ${available}.`);
      continue;
    }
    const unitPrice = unitPriceFor(variant.price, variant.priceTiers, productQty.get(variant.productId) ?? item.qty);
    lines.push({
      variantId: variant.variantId,
      title: variant.title,
      color: variant.colorName,
      qty: item.qty,
      unitPrice,
      subtotal: unitPrice * item.qty,
    });
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, lines, total: lines.reduce((sum, line) => sum + line.subtotal, 0) };
}

// El stock baja solo cuando el admin confirma, porque no todo chat de WhatsApp termina en compra
export function stockChanges(lines: OrderLine[], from: OrderStatus, to: OrderStatus): { variantId: number; delta: number }[] | null {
  if (from === 'pending' && to === 'confirmed') return lines.map((line) => ({ variantId: line.variantId, delta: -line.qty }));
  if (from === 'pending' && to === 'cancelled') return [];
  if (from === 'confirmed' && to === 'cancelled') return lines.map((line) => ({ variantId: line.variantId, delta: line.qty }));
  // Los pedidos no se borran: si un cliente cancelado vuelve a comprar, el mismo pedido se confirma de nuevo
  if (from === 'cancelled' && to === 'confirmed') return lines.map((line) => ({ variantId: line.variantId, delta: -line.qty }));
  return null;
}

export function orderCode(id: number): string {
  return `EC-${String(id).padStart(4, '0')}`;
}
