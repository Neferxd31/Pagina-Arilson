import type { APIContext, APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { formatWhatsapp } from '../../lib/content';
import { countRecentOrderAttempts, createOrder, getVariantsForOrder, recordOrderAttempt } from '../../lib/db';
import { orderCode, parseOrderRequest, priceOrder } from '../../lib/orders';
import { hashClientIp, isOverOrderLimit } from '../../lib/rate-limit';
import { loadSiteContent } from '../../lib/server/site-content';
import { getDb } from '../../lib/server/supabase';
import { buildOrderMessage, whatsappUrl } from '../../lib/whatsapp';

// The adapter knows the visitor IP; the dev server sometimes can't tell
function clientIp(context: APIContext): string {
  try {
    return context.clientAddress;
  } catch {
    return 'unknown';
  }
}

export const POST: APIRoute = async (context) => {
  const body = (await context.request.json().catch(() => null)) as { website?: unknown } | null;

  // Campo trampa: es invisible para las personas, así que si llega lleno lo envió un bot
  if (typeof body?.website === 'string' && body.website !== '') {
    return Response.json({ errors: ['No pudimos registrar el pedido.'] }, { status: 400 });
  }

  const parsed = parseOrderRequest(body);
  if (!parsed.ok) return Response.json({ errors: parsed.errors }, { status: 400 });

  const db = getDb();
  // El admin puede cambiar el WhatsApp desde Contenido; los pedidos siempre van al número vigente
  const { store } = await loadSiteContent(context.locals);
  const ipHash = await hashClientIp(clientIp(context), getSecret('SUPABASE_SECRET_KEY') ?? '');
  if (isOverOrderLimit(await countRecentOrderAttempts(db, ipHash))) {
    const errors = [`Ya registraste varios pedidos en la última hora. Escríbenos directamente al WhatsApp ${formatWhatsapp(store.whatsappNumber)}.`];
    return Response.json({ errors }, { status: 429 });
  }

  const variants = await getVariantsForOrder(
    db,
    parsed.items.map((item) => item.variantId),
  );
  const priced = priceOrder(parsed.items, variants);
  if (!priced.ok) return Response.json({ errors: priced.errors }, { status: 409 });

  const { customer } = parsed;
  const orderId = await createOrder(db, {
    customerName: customer.name,
    city: customer.city,
    address: customer.address,
    notes: customer.notes,
    items: priced.lines,
    total: priced.total,
  });
  await recordOrderAttempt(db, ipHash);

  const message = buildOrderMessage(orderCode(orderId), priced.lines, priced.total, customer);
  return Response.json({ whatsappUrl: whatsappUrl(store.whatsappNumber, message) });
};
