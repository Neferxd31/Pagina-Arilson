import type { APIRoute } from 'astro';
import { getDb } from '../../../../lib/server/supabase';
import { recordAdminChange } from '../../../../lib/admin-log';
import { getOrder, getVariantsForOrder, setOrderStatus } from '../../../../lib/db';
import { orderCode, stockChanges, type OrderStatus } from '../../../../lib/orders';

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'cancelled'];

export const PATCH: APIRoute = async (context) => {
  const order = await getOrder(getDb(), Number(context.params.id));
  if (!order) return Response.json({ errors: ['El pedido no existe.'] }, { status: 404 });

  const body = (await context.request.json().catch(() => null)) as { status?: OrderStatus } | null;
  const status = body?.status;
  if (!status || !STATUSES.includes(status)) return Response.json({ errors: ['Estado inválido.'] }, { status: 400 });

  const changes = stockChanges(order.items, order.status, status);
  if (changes === null) return Response.json({ errors: ['Ese cambio de estado no está permitido.'] }, { status: 409 });

  const updated = await setOrderStatus(getDb(), order.id, order.status, status, changes);
  if (!updated) {
    if (status === 'confirmed') {
      const variants = await getVariantsForOrder(getDb(), order.items.map((item) => item.variantId));
      const shortages = order.items
        .filter((item) => (variants.find((variant) => variant.variantId === item.variantId)?.stock ?? 0) < item.qty)
        .map((item) => `${item.title} (${item.color}): no hay stock suficiente para ${item.qty}.`);
      if (shortages.length > 0) return Response.json({ errors: shortages }, { status: 409 });
    }
    return Response.json({ errors: ['El pedido o el inventario cambió. Recarga la página e intenta de nuevo.'] }, { status: 409 });
  }

  await recordAdminChange(context, status === 'confirmed' ? 'order.confirmed' : 'order.cancelled', orderCode(order.id));
  return Response.json({ id: order.id, status });
};
