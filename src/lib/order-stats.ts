import type { Order } from './db';
import { addDays, bogotaDay } from './order-filters';

type StatsOrder = Pick<Order, 'total' | 'status' | 'city' | 'items' | 'createdAt'>;

export interface SeriesPoint {
  key: string;
  label: string;
  revenue: number;
  orders: number;
}

export interface RankedItem {
  label: string;
  units: number;
  revenue: number;
}

export interface OrderStats {
  revenue: number;
  confirmedCount: number;
  pendingCount: number;
  pendingValue: number;
  cancelledCount: number;
  totalCount: number;
  averageTicket: number;
  confirmationRate: number;
  unitsSold: number;
  seriesUnit: 'day' | 'week';
  series: SeriesPoint[];
  topProducts: RankedItem[];
  topCities: RankedItem[];
}

export interface MonthProjection {
  monthToDate: number;
  projected: number;
  daysElapsed: number;
  daysInMonth: number;
  previousMonthTotal: number;
  previousSamePeriod: number;
}

// Más de dos meses de barras diarias no se leen; desde ahí se agrupa por semana
const MAX_DAILY_POINTS = 62;
const TOP_LIMIT = 8;

const dayLabel = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

// Las semanas empiezan el lunes
function weekStart(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

function cityKey(city: string): string {
  return city.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

function rank(entries: Map<string, RankedItem>): RankedItem[] {
  return [...entries.values()].sort((a, b) => b.revenue - a.revenue || b.units - a.units).slice(0, TOP_LIMIT);
}

// Las ventas son los pedidos confirmados, agrupados por el día en que el cliente hizo el pedido (hora de Colombia)
export function computeOrderStats(orders: StatsOrder[], from: string, to: string): OrderStats {
  const confirmed = orders.filter((order) => order.status === 'confirmed');
  const pending = orders.filter((order) => order.status === 'pending');
  const revenue = confirmed.reduce((sum, order) => sum + order.total, 0);

  const seriesUnit = daysBetween(from, to) + 1 > MAX_DAILY_POINTS ? 'week' : 'day';
  const bucketOf = (day: string) => (seriesUnit === 'week' ? weekStart(day) : day);
  const step = seriesUnit === 'week' ? 7 : 1;

  const series = new Map<string, SeriesPoint>();
  for (let day = bucketOf(from); day <= to; day = addDays(day, step)) {
    const label = dayLabel.format(new Date(`${day}T00:00:00Z`)).replace('.', '');
    series.set(day, { key: day, label: seriesUnit === 'week' ? `sem. ${label}` : label, revenue: 0, orders: 0 });
  }

  const products = new Map<string, RankedItem>();
  const cities = new Map<string, RankedItem>();
  let unitsSold = 0;

  for (const order of confirmed) {
    const point = series.get(bucketOf(bogotaDay(order.createdAt)));
    if (point) {
      point.revenue += order.total;
      point.orders += 1;
    }

    const key = cityKey(order.city);
    const city = cities.get(key) ?? { label: order.city.trim(), units: 0, revenue: 0 };
    city.units += 1;
    city.revenue += order.total;
    cities.set(key, city);

    for (const line of order.items) {
      unitsSold += line.qty;
      const product = products.get(line.title) ?? { label: line.title, units: 0, revenue: 0 };
      product.units += line.qty;
      product.revenue += line.subtotal;
      products.set(line.title, product);
    }
  }

  return {
    revenue,
    confirmedCount: confirmed.length,
    pendingCount: pending.length,
    pendingValue: pending.reduce((sum, order) => sum + order.total, 0),
    cancelledCount: orders.filter((order) => order.status === 'cancelled').length,
    totalCount: orders.length,
    averageTicket: confirmed.length > 0 ? Math.round(revenue / confirmed.length) : 0,
    confirmationRate: orders.length > 0 ? confirmed.length / orders.length : 0,
    unitsSold,
    seriesUnit,
    series: [...series.values()],
    topProducts: rank(products),
    topCities: rank(cities),
  };
}

// Estimación simple: si el mes sigue al ritmo de los días que van, ¿cuánto se venderá en total?
// orders debe traer al menos desde el primer día del mes anterior
export function projectMonth(orders: StatsOrder[], today: string): MonthProjection {
  const monthStart = `${today.slice(0, 7)}-01`;
  const previousStart = `${addDays(monthStart, -1).slice(0, 7)}-01`;
  // 31 días después del día 1 siempre se cae en el mes siguiente
  const nextMonthStart = `${addDays(monthStart, 31).slice(0, 7)}-01`;
  const daysElapsed = daysBetween(monthStart, today) + 1;
  const daysInMonth = daysBetween(monthStart, nextMonthStart);
  const samePeriodEnd = addDays(previousStart, Math.min(daysElapsed, daysBetween(previousStart, monthStart)) - 1);

  let monthToDate = 0;
  let previousMonthTotal = 0;
  let previousSamePeriod = 0;
  for (const order of orders) {
    if (order.status !== 'confirmed') continue;
    const day = bogotaDay(order.createdAt);
    if (day >= monthStart && day <= today) monthToDate += order.total;
    if (day >= previousStart && day < monthStart) previousMonthTotal += order.total;
    if (day >= previousStart && day <= samePeriodEnd) previousSamePeriod += order.total;
  }

  return {
    monthToDate,
    projected: Math.round((monthToDate / daysElapsed) * daysInMonth),
    daysElapsed,
    daysInMonth,
    previousMonthTotal,
    previousSamePeriod,
  };
}
