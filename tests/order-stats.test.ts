import { describe, expect, it } from 'vitest';
import { computeOrderStats, projectMonth } from '../src/lib/order-stats';

const line = (title: string, qty: number, unitPrice: number) => ({ variantId: 1, title, color: 'Negro', qty, unitPrice, subtotal: qty * unitPrice });

const orders = [
  { status: 'confirmed' as const, total: 100000, city: 'Cúcuta', createdAt: '2026-12-01T15:00:00Z', items: [line('Audífonos', 2, 50000)] },
  { status: 'confirmed' as const, total: 30000, city: 'cucuta ', createdAt: '2026-12-02T03:00:00Z', items: [line('Cable', 1, 30000)] },
  { status: 'pending' as const, total: 80000, city: 'Bogotá', createdAt: '2026-12-02T15:00:00Z', items: [line('Reloj', 1, 80000)] },
  { status: 'cancelled' as const, total: 50000, city: 'Bogotá', createdAt: '2026-12-03T15:00:00Z', items: [line('Audífonos', 1, 50000)] },
];

describe('computeOrderStats', () => {
  const stats = computeOrderStats(orders, '2026-12-01', '2026-12-03');

  it('counts only confirmed orders as sales', () => {
    expect(stats.revenue).toBe(130000);
    expect(stats.confirmedCount).toBe(2);
    expect(stats.averageTicket).toBe(65000);
    expect(stats.unitsSold).toBe(3);
    expect(stats.confirmationRate).toBe(0.5);
    expect(stats.pendingValue).toBe(80000);
  });

  it('groups sales by Colombian day, including empty days', () => {
    expect(stats.seriesUnit).toBe('day');
    // The 03:00 UTC order of Dec 2 is still Dec 1 in Colombia
    expect(stats.series.map((point) => [point.key, point.revenue])).toEqual([
      ['2026-12-01', 130000],
      ['2026-12-02', 0],
      ['2026-12-03', 0],
    ]);
  });

  it('ranks products and merges cities written differently', () => {
    expect(stats.topProducts[0]).toEqual({ label: 'Audífonos', units: 2, revenue: 100000 });
    expect(stats.topCities).toEqual([{ label: 'Cúcuta', units: 2, revenue: 130000 }]);
  });

  it('switches to weeks for long ranges', () => {
    const yearly = computeOrderStats(orders, '2026-01-01', '2026-12-31');
    expect(yearly.seriesUnit).toBe('week');
    expect(yearly.series[0].key).toBe('2025-12-29');
  });
});

describe('projectMonth', () => {
  it('projects the month from the daily pace and compares with last month', () => {
    const projection = projectMonth(
      [
        { status: 'confirmed', total: 60000, city: '', items: [], createdAt: '2026-11-02T15:00:00Z' },
        { status: 'confirmed', total: 90000, city: '', items: [], createdAt: '2026-11-20T15:00:00Z' },
        { status: 'confirmed', total: 100000, city: '', items: [], createdAt: '2026-12-03T15:00:00Z' },
        { status: 'pending', total: 999000, city: '', items: [], createdAt: '2026-12-04T15:00:00Z' },
      ],
      '2026-12-05',
    );
    expect(projection).toEqual({
      monthToDate: 100000,
      projected: 620000,
      daysElapsed: 5,
      daysInMonth: 31,
      previousMonthTotal: 150000,
      previousSamePeriod: 60000,
    });
  });
});
