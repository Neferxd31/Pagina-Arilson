import type { SupabaseClient } from '@supabase/supabase-js';
import { contentImageKeys, mergeContent, type SectionKey, type SectionValues, type SiteContent } from './content';
import { PAGE_SIZE, type CatalogFilters } from './catalog';
import { slugify, uniqueSlug } from './format';
import { looseLikePattern, orderDateRange, orderIdFromSearch, type OrderFilters } from './order-filters';
import type { OrderLine, OrderStatus, VariantForOrder } from './orders';
import type { PriceTier } from './pricing';
import type { ProductInput } from './product-input';

// All queries run on the server with the secret-key client from src/lib/server/supabase.ts
export type Db = SupabaseClient;

export interface Variant {
  id: number;
  colorName: string;
  colorHex: string;
  imageKey: string;
  stock: number;
}

export interface Product {
  id: number;
  slug: string;
  title: string;
  category: string;
  price: number;
  compareAtPrice: number | null;
  suggestedPrice: number | null;
  priceTiers: PriceTier[];
  shortDescription: string;
  howToUse: string;
  specs: string;
  warranty: string;
  videoUrl: string;
  tags: string[];
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
  isNew: boolean;
  comboItems: number[];
  variants: Variant[];
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  position: number;
  productCount: number;
}

export type HomeSection = 'featured' | 'new' | 'sale';

export interface Order {
  id: number;
  customerName: string;
  city: string;
  address: string;
  notes: string;
  items: OrderLine[];
  total: number;
  status: OrderStatus;
  createdAt: string;
}

interface VariantRow {
  id: number;
  product_id: number;
  color_name: string;
  color_hex: string;
  image_key: string;
  stock: number;
  position: number;
}

interface ProductRow {
  id: number;
  slug: string;
  title: string;
  category: string;
  price: number;
  compare_at_price: number | null;
  suggested_price: number | null;
  price_tiers: PriceTier[];
  short_description: string;
  how_to_use: string;
  specs: string;
  warranty: string;
  video_url: string;
  tags: string;
  images: string[];
  is_active: boolean;
  is_featured: boolean;
  is_new: boolean;
  combo_items: number[];
  updated_at: string;
  variants: VariantRow[];
}

interface OrderRow {
  id: number;
  customer_name: string;
  city: string;
  address: string;
  notes: string;
  items: OrderLine[];
  total: number;
  status: OrderStatus;
  created_at: string;
}

const PRODUCT_WITH_VARIANTS = '*, variants(*)';

// Supabase returns errors instead of throwing; turn them into exceptions so pages fail loudly instead of showing empty data
function check<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(`Supabase: ${error.message}`);
  return data;
}

function toVariant(row: VariantRow): Variant {
  return { id: row.id, colorName: row.color_name, colorHex: row.color_hex, imageKey: row.image_key, stock: row.stock };
}

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    price: row.price,
    compareAtPrice: row.compare_at_price,
    suggestedPrice: row.suggested_price,
    priceTiers: row.price_tiers,
    shortDescription: row.short_description,
    howToUse: row.how_to_use,
    specs: row.specs,
    warranty: row.warranty,
    videoUrl: row.video_url,
    tags: row.tags ? row.tags.split(',') : [],
    images: row.images,
    isActive: row.is_active,
    isFeatured: row.is_featured,
    isNew: row.is_new,
    comboItems: row.combo_items ?? [],
    variants: [...(row.variants ?? [])].sort((a, b) => a.position - b.position || a.id - b.id).map(toVariant),
  };
}

function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    customerName: row.customer_name,
    city: row.city,
    address: row.address,
    notes: row.notes,
    items: row.items,
    total: row.total,
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function listAllProducts(db: Db): Promise<Product[]> {
  const rows = check(
    await db
      .from('products')
      .select(PRODUCT_WITH_VARIANTS)
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false }),
  );
  return (rows as ProductRow[]).map(toProduct);
}

export async function searchProducts(db: Db, filters: CatalogFilters): Promise<{ products: Product[]; total: number }> {
  const page = check(
    await db.rpc('search_products', {
      p_search: filters.search,
      p_category: filters.category,
      p_min: filters.minPrice,
      p_max: filters.maxPrice,
      p_in_stock: filters.inStock,
      p_on_sale: filters.onSale,
      p_new: filters.isNew,
      p_sort: filters.sort,
      p_limit: PAGE_SIZE,
      p_offset: (filters.page - 1) * PAGE_SIZE,
    }),
  ) as { id: number; total: number }[];
  if (page.length === 0) return { products: [], total: 0 };

  const ids = page.map((row) => row.id);
  const rows = check(await db.from('products').select(PRODUCT_WITH_VARIANTS).in('id', ids)) as ProductRow[];
  const byId = new Map(rows.map((row) => [row.id, toProduct(row)]));
  const products = ids.flatMap((id) => byId.get(id) ?? []);
  return { products, total: Number(page[0].total) };
}

export async function listHomeSection(db: Db, section: HomeSection, limit: number): Promise<Product[]> {
  let query = db.from('products').select(PRODUCT_WITH_VARIANTS).eq('is_active', true);
  if (section === 'featured') query = query.eq('is_featured', true);
  if (section === 'new') query = query.eq('is_new', true);
  if (section === 'sale') query = query.not('compare_at_price', 'is', null);

  const rows = check(await query.order('created_at', { ascending: false }).order('id', { ascending: false }).limit(limit));
  return (rows as ProductRow[]).map(toProduct);
}

export async function listLatestProducts(db: Db, limit: number): Promise<Product[]> {
  const rows = check(
    await db
      .from('products')
      .select(PRODUCT_WITH_VARIANTS)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit),
  );
  return (rows as ProductRow[]).map(toProduct);
}

export async function listCategories(db: Db): Promise<Category[]> {
  const rows = check(await db.from('categories').select('*, products(count)').order('position').order('name')) as {
    id: number;
    slug: string;
    name: string;
    position: number;
    products: { count: number }[];
  }[];
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    position: row.position,
    productCount: row.products[0]?.count ?? 0,
  }));
}

export async function createCategory(db: Db, name: string, position: number): Promise<void> {
  const base = slugify(name);
  const taken = check(await db.from('categories').select('slug').like('slug', `${base}%`)) as { slug: string }[];
  const slug = uniqueSlug(base, taken.map((row) => row.slug));
  check(await db.from('categories').insert({ slug, name, position }));
}

// The slug never changes on rename so products and shared filter links keep working
export async function updateCategory(db: Db, id: number, name: string, position: number): Promise<void> {
  check(await db.from('categories').update({ name, position }).eq('id', id));
}

export async function deleteCategory(db: Db, id: number): Promise<void> {
  check(await db.from('categories').delete().eq('id', id));
}

export async function getProductBySlug(db: Db, slug: string): Promise<Product | null> {
  const row = check(await db.from('products').select(PRODUCT_WITH_VARIANTS).eq('slug', slug).eq('is_active', true).maybeSingle());
  return row ? toProduct(row as ProductRow) : null;
}

export async function getProductById(db: Db, id: number): Promise<Product | null> {
  if (!Number.isSafeInteger(id)) return null;
  const row = check(await db.from('products').select(PRODUCT_WITH_VARIANTS).eq('id', id).maybeSingle());
  return row ? toProduct(row as ProductRow) : null;
}

function productPayload(input: ProductInput, slug?: string) {
  return {
    ...(slug ? { slug } : {}),
    title: input.title,
    category: input.category,
    price: input.price,
    compare_at_price: input.compareAtPrice,
    suggested_price: input.suggestedPrice,
    price_tiers: input.priceTiers,
    short_description: input.shortDescription,
    how_to_use: input.howToUse,
    specs: input.specs,
    warranty: input.warranty,
    video_url: input.videoUrl,
    tags: input.tags.join(','),
    images: input.images,
    is_active: input.isActive,
    is_featured: input.isFeatured,
    is_new: input.isNew,
    combo_items: input.comboItems,
  };
}

function variantsPayload(input: ProductInput) {
  return input.variants.map((variant) => ({
    id: variant.id,
    color_name: variant.colorName,
    color_hex: variant.colorHex,
    image_key: variant.imageKey,
    stock: variant.stock,
  }));
}

// Product and colors are saved in one database transaction (function save_product)
export async function createProduct(db: Db, input: ProductInput): Promise<number> {
  const base = slugify(input.title);
  const taken = check(await db.from('products').select('slug').like('slug', `${base}%`)) as { slug: string }[];
  const slug = uniqueSlug(base, taken.map((row) => row.slug));
  return check(
    await db.rpc('save_product', { p_id: null, p_product: productPayload(input, slug), p_variants: variantsPayload(input) }),
  ) as number;
}

export async function updateProduct(db: Db, id: number, input: ProductInput): Promise<void> {
  check(await db.rpc('save_product', { p_id: id, p_product: productPayload(input), p_variants: variantsPayload(input) }));
}

// Lista liviana para elegir los productos de un combo en el admin
export async function listProductOptions(db: Db): Promise<{ id: number; title: string; price: number; isActive: boolean }[]> {
  const rows = check(await db.from('products').select('id, title, price, is_active').order('title')) as {
    id: number;
    title: string;
    price: number;
    is_active: boolean;
  }[];
  return rows.map((row) => ({ id: row.id, title: row.title, price: row.price, isActive: row.is_active }));
}

export async function listProductsByIds(db: Db, ids: number[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const rows = check(await db.from('products').select(PRODUCT_WITH_VARIANTS).in('id', ids).eq('is_active', true)) as ProductRow[];
  const byId = new Map(rows.map((row) => [row.id, toProduct(row)]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export async function deleteProduct(db: Db, id: number): Promise<void> {
  check(await db.from('products').delete().eq('id', id));
}

export async function getVariantsForOrder(db: Db, variantIds: number[]): Promise<VariantForOrder[]> {
  if (variantIds.length === 0) return [];
  const rows = check(
    await db.from('variants').select('id, product_id, color_name, stock, products(title, price, price_tiers, is_active)').in('id', variantIds),
  ) as unknown as {
    id: number;
    product_id: number;
    color_name: string;
    stock: number;
    products: { title: string; price: number; price_tiers: PriceTier[]; is_active: boolean };
  }[];

  return rows.map((row) => ({
    variantId: row.id,
    productId: row.product_id,
    title: row.products.title,
    colorName: row.color_name,
    price: row.products.price,
    priceTiers: row.products.price_tiers,
    stock: row.stock,
    isActive: row.products.is_active,
  }));
}

export async function createOrder(
  db: Db,
  order: { customerName: string; city: string; address: string; notes: string; items: OrderLine[]; total: number },
): Promise<number> {
  // El pedido solo llega aquí si el cliente marcó la autorización de datos (lo valida parseOrderRequest)
  const row = check(
    await db
      .from('orders')
      .insert({
        customer_name: order.customerName,
        city: order.city,
        address: order.address,
        notes: order.notes,
        items: order.items,
        total: order.total,
        privacy_accepted_at: new Date().toISOString(),
      })
      .select('id')
      .single(),
  ) as { id: number };
  return row.id;
}

function filteredOrders(db: Db, filters: Omit<OrderFilters, 'page'>, count?: 'exact') {
  let query = db.from('orders').select('*', count ? { count } : undefined);
  if (filters.status !== 'all') query = query.eq('status', filters.status);

  const { startIso, endIso } = orderDateRange(filters);
  if (startIso) query = query.gte('created_at', startIso);
  if (endIso) query = query.lt('created_at', endIso);
  if (filters.city) query = query.ilike('city', looseLikePattern(filters.city));

  if (filters.search) {
    const id = orderIdFromSearch(filters.search);
    query = id === null ? query.ilike('customer_name', looseLikePattern(filters.search)) : query.eq('id', id);
  }
  return query;
}

export async function listOrdersPage(db: Db, filters: OrderFilters, pageSize: number): Promise<{ orders: Order[]; total: number }> {
  const offset = (filters.page - 1) * pageSize;
  const { data, error, count } = await filteredOrders(db, filters, 'exact')
    .order('id', { ascending: false })
    .range(offset, offset + pageSize - 1);
  if (error) throw new Error(`Supabase: ${error.message}`);
  return { orders: (data as OrderRow[]).map(toOrder), total: count ?? 0 };
}

// Supabase entrega máximo 1000 filas por consulta; para exportar y estadísticas se piden por tandas
const ORDER_BATCH = 1000;
export const MAX_ORDERS_IN_REPORT = 20_000;

export async function listAllOrders(db: Db, filters: Omit<OrderFilters, 'page'>): Promise<Order[]> {
  const orders: Order[] = [];
  for (let offset = 0; offset < MAX_ORDERS_IN_REPORT; offset += ORDER_BATCH) {
    const rows = check(
      await filteredOrders(db, filters)
        .order('id', { ascending: true })
        .range(offset, offset + ORDER_BATCH - 1),
    ) as OrderRow[];
    orders.push(...rows.map(toOrder));
    if (rows.length < ORDER_BATCH) break;
  }
  return orders;
}

export async function countPendingOrders(db: Db): Promise<number> {
  const { count, error } = await db.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending');
  if (error) throw new Error(`Supabase: ${error.message}`);
  return count ?? 0;
}

export async function getOrder(db: Db, id: number): Promise<Order | null> {
  if (!Number.isSafeInteger(id)) return null;
  const row = check(await db.from('orders').select('*').eq('id', id).maybeSingle());
  return row ? toOrder(row as OrderRow) : null;
}

// Status and stock change together in one transaction (function set_order_status).
// Returns false when the order already changed or there is not enough stock.
export async function setOrderStatus(
  db: Db,
  id: number,
  previousStatus: OrderStatus,
  status: OrderStatus,
  changes: { variantId: number; delta: number }[],
): Promise<boolean> {
  const deltas: Record<number, number> = {};
  for (const { variantId, delta } of changes) deltas[variantId] = (deltas[variantId] ?? 0) + delta;

  return check(
    await db.rpc('set_order_status', { p_order_id: id, p_previous: previousStatus, p_status: status, p_deltas: deltas }),
  ) as boolean;
}

export interface ActivityEntry {
  id: number;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
}

export async function logActivity(db: Db, actor: string, action: string, target: string): Promise<void> {
  check(await db.from('activity_log').insert({ actor, action, target }));
}

export async function listActivity(db: Db, limit: number): Promise<ActivityEntry[]> {
  const rows = check(await db.from('activity_log').select('*').order('id', { ascending: false }).limit(limit)) as {
    id: number;
    actor: string;
    action: string;
    target: string;
    created_at: string;
  }[];
  return rows.map((row) => ({ id: row.id, actor: row.actor, action: row.action, target: row.target, createdAt: row.created_at }));
}

function oneHourAgo(): string {
  return new Date(Date.now() - 60 * 60 * 1000).toISOString();
}

export async function countRecentOrderAttempts(db: Db, ipHash: string): Promise<number> {
  const { count, error } = await db
    .from('order_attempts')
    .select('*', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .gt('created_at', oneHourAgo());
  if (error) throw new Error(`Supabase: ${error.message}`);
  return count ?? 0;
}

// Old fingerprints are deleted on every insert, so the table never keeps more than the last hour
export async function recordOrderAttempt(db: Db, ipHash: string): Promise<void> {
  check(await db.from('order_attempts').delete().lte('created_at', oneHourAgo()));
  check(await db.from('order_attempts').insert({ ip_hash: ipHash }));
}

export interface DashboardStats {
  pendingOrders: number;
  activeProducts: number;
  hiddenProducts: number;
  soldOutProducts: number;
}

export interface LowStockItem {
  productId: number;
  title: string;
  colorName: string;
  stock: number;
}

export async function getDashboardStats(db: Db): Promise<DashboardStats> {
  const stats = check(await db.rpc('dashboard_stats')) as Record<string, number>;
  return {
    pendingOrders: stats.pending_orders,
    activeProducts: stats.active_products,
    hiddenProducts: stats.hidden_products,
    soldOutProducts: stats.sold_out_products,
  };
}

export async function listLowStock(db: Db, threshold: number): Promise<LowStockItem[]> {
  const rows = check(
    await db
      .from('variants')
      .select('product_id, color_name, stock, products!inner(title, is_active)')
      .eq('products.is_active', true)
      .gte('stock', 1)
      .lte('stock', threshold)
      .order('stock')
      .limit(20),
  ) as unknown as { product_id: number; color_name: string; stock: number; products: { title: string } }[];
  return rows.map((row) => ({ productId: row.product_id, title: row.products.title, colorName: row.color_name, stock: row.stock }));
}

export async function listUsedImageKeys(db: Db): Promise<Set<string>> {
  const [products, variants, content] = await Promise.all([
    db.from('products').select('images'),
    db.from('variants').select('image_key').neq('image_key', ''),
    getSiteContent(db),
  ]);
  const keys = new Set<string>();
  for (const row of check(products) as { images: string[] }[]) for (const key of row.images) keys.add(key);
  for (const row of check(variants) as { image_key: string }[]) keys.add(row.image_key);
  // Las imágenes de los banners viven en el mismo bucket; la limpieza no debe borrarlas
  for (const key of contentImageKeys(content)) keys.add(key);
  return keys;
}

export async function getSiteContent(db: Db): Promise<SiteContent> {
  const rows = check(await db.from('site_settings').select('key, value')) as { key: string; value: unknown }[];
  return mergeContent(rows);
}

export async function saveSiteSection(db: Db, key: SectionKey, value: SectionValues): Promise<void> {
  check(await db.from('site_settings').upsert({ key, value, updated_at: new Date().toISOString() }));
}

export async function listSitemapProducts(db: Db): Promise<{ slug: string; updatedAt: string }[]> {
  const rows = check(await db.from('products').select('slug, updated_at').eq('is_active', true).order('id')) as {
    slug: string;
    updated_at: string;
  }[];
  return rows.map((row) => ({ slug: row.slug, updatedAt: row.updated_at }));
}
