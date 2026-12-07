import { describe, expect, it } from 'vitest';
import { bogotaDay, filtersToQuery, looseLikePattern, orderDateRange, orderIdFromSearch, parseOrderFilters } from '../src/lib/order-filters';

const parse = (query: string) => parseOrderFilters(new URLSearchParams(query), 'pending');

describe('parseOrderFilters', () => {
  it('uses the default status and ignores invalid values', () => {
    expect(parse('estado=borrado&desde=ayer&pagina=-2')).toEqual({ status: 'pending', from: '', to: '', city: '', search: '', page: 1 });
  });

  it('reads every filter', () => {
    expect(parse('estado=all&desde=2026-12-01&hasta=2026-12-06&ciudad= Cúcuta &q=Ana&pagina=3')).toEqual({
      status: 'all',
      from: '2026-12-01',
      to: '2026-12-06',
      city: 'Cúcuta',
      search: 'Ana',
      page: 3,
    });
  });

  it('round-trips through the query string', () => {
    const filters = parse('estado=confirmed&desde=2026-12-01&q=EC-0007&pagina=2');
    expect(filtersToQuery(filters)).toBe('estado=confirmed&desde=2026-12-01&q=EC-0007&pagina=2');
    expect(filtersToQuery(filters, { page: 1 })).toBe('estado=confirmed&desde=2026-12-01&q=EC-0007');
  });
});

describe('dates in Colombia time', () => {
  it('turns a date range into UTC limits that include the whole last day', () => {
    expect(orderDateRange({ from: '2026-12-01', to: '2026-12-06' })).toEqual({
      startIso: '2026-12-01T05:00:00.000Z',
      endIso: '2026-12-07T05:00:00.000Z',
    });
    expect(orderDateRange({ from: '', to: '' })).toEqual({ startIso: null, endIso: null });
  });

  it('counts a late-night order on its Colombian date', () => {
    expect(bogotaDay('2026-12-06T03:30:00+00:00')).toBe('2026-12-05');
    expect(bogotaDay('2026-12-06T05:00:00+00:00')).toBe('2026-12-06');
  });
});

describe('looseLikePattern', () => {
  it('ignores accents and escapes wildcards typed by the admin', () => {
    expect(looseLikePattern('Cúcuta')).toBe('%C_c_t_%');
    expect(looseLikePattern('50%x')).toBe(String.raw`%50\%x%`);
  });
});

describe('orderIdFromSearch', () => {
  it('reads order codes and plain numbers', () => {
    expect(orderIdFromSearch('EC-0007')).toBe(7);
    expect(orderIdFromSearch('ec12')).toBe(12);
    expect(orderIdFromSearch('15')).toBe(15);
  });

  it('treats any other text as a customer name', () => {
    expect(orderIdFromSearch('Ana Pérez')).toBeNull();
  });
});
