import type { APIRoute } from 'astro';
import { listAllOrders, logActivity } from '../../../../lib/db';
import { ordersToCsv } from '../../../../lib/order-export';
import { bogotaDay, parseOrderFilters } from '../../../../lib/order-filters';
import { getDb } from '../../../../lib/server/supabase';

// Exporta los pedidos que coinciden con los filtros de la página de pedidos (sin paginar)
export const GET: APIRoute = async ({ url, locals }) => {
  const filters = parseOrderFilters(url.searchParams, 'all');
  const orders = await listAllOrders(getDb(), filters);

  const from = filters.from || 'inicio';
  const to = filters.to || bogotaDay(new Date());
  // El archivo lleva datos personales de clientes, así que queda registro de quién lo descargó
  await logActivity(getDb(), locals.adminEmail ?? 'desconocido', 'orders.export', `${orders.length} pedidos (${from} a ${to})`);

  return new Response(ordersToCsv(orders), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="pedidos-${from}-a-${to}.csv"`,
    },
  });
};
