import type { OrderStatus } from './orders';

export type StatusFilter = OrderStatus | 'all';

export interface OrderFilters {
  status: StatusFilter;
  // Fechas "AAAA-MM-DD" en hora de Colombia; vacías = sin límite
  from: string;
  to: string;
  city: string;
  search: string;
  page: number;
}

const STATUSES: StatusFilter[] = ['all', 'pending', 'confirmed', 'cancelled'];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ORDER_CODE_PATTERN = /^(?:ec-?)?0*(\d{1,9})$/i;
// Colombia no cambia de hora en el año, así que el desfase con UTC es siempre -5
const BOGOTA_OFFSET = '-05:00';
const DAY_MS = 24 * 60 * 60 * 1000;

function readDate(value: string | null): string {
  if (!value || !DATE_PATTERN.test(value)) return '';
  return Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ? '' : value;
}

export function parseOrderFilters(params: URLSearchParams, defaultStatus: StatusFilter): OrderFilters {
  const status = params.get('estado') as StatusFilter | null;
  const page = Number(params.get('pagina'));
  return {
    status: status && STATUSES.includes(status) ? status : defaultStatus,
    from: readDate(params.get('desde')),
    to: readDate(params.get('hasta')),
    city: (params.get('ciudad') ?? '').trim().slice(0, 60),
    search: (params.get('q') ?? '').trim().slice(0, 80),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

// Query string for links that keep the current filters (pagination, export, tabs)
export function filtersToQuery(filters: OrderFilters, overrides: Partial<OrderFilters> = {}): string {
  const merged = { ...filters, ...overrides };
  const params = new URLSearchParams();
  params.set('estado', merged.status);
  if (merged.from) params.set('desde', merged.from);
  if (merged.to) params.set('hasta', merged.to);
  if (merged.city) params.set('ciudad', merged.city);
  if (merged.search) params.set('q', merged.search);
  if (merged.page > 1) params.set('pagina', String(merged.page));
  return params.toString();
}

export function bogotaDayStart(date: string): string {
  return new Date(`${date}T00:00:00${BOGOTA_OFFSET}`).toISOString();
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

// Día del calendario colombiano en que cayó un instante ("2026-12-06T03:00:00Z" → "2026-12-05")
export function bogotaDay(isoDate: string | Date): string {
  const time = typeof isoDate === 'string' ? Date.parse(isoDate) : isoDate.getTime();
  return new Date(time - 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// "hasta" incluye el día completo, por eso el límite es el inicio del día siguiente
export function orderDateRange(filters: Pick<OrderFilters, 'from' | 'to'>): { startIso: string | null; endIso: string | null } {
  return {
    startIso: filters.from ? bogotaDayStart(filters.from) : null,
    endIso: filters.to ? bogotaDayStart(addDays(filters.to, 1)) : null,
  };
}

// "EC-0007", "ec7" o "7" buscan por número de pedido; cualquier otro texto busca por nombre del cliente
export function orderIdFromSearch(search: string): number | null {
  const match = ORDER_CODE_PATTERN.exec(search.trim());
  return match ? Number(match[1]) : null;
}

// Búsqueda que ignora tildes: cada vocal acepta cualquier letra, así "cucuta" encuentra "Cúcuta"
export function looseLikePattern(text: string): string {
  const plain = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return `%${plain.replace(/[\\%_]/g, '\\$&').replace(/[aeiou]/gi, '_')}%`;
}
