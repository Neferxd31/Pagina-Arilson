import type { APIRoute } from 'astro';
import { getDb } from '../lib/server/supabase';
import { listCategories, listSitemapProducts } from '../lib/db';
import { buildSitemap } from '../lib/seo';

const STATIC_PAGES = ['/', '/productos', '/nosotros', '/contacto', '/envios', '/terminos', '/privacidad'];

export const GET: APIRoute = async ({ url }) => {
  const [products, categories] = await Promise.all([listSitemapProducts(getDb()), listCategories(getDb())]);

  const urls = [
    ...STATIC_PAGES.map((path) => ({ loc: `${url.origin}${path}` })),
    ...categories
      .filter((category) => category.productCount > 0)
      .map((category) => ({ loc: `${url.origin}/productos?categoria=${category.slug}` })),
    // Supabase dates look like "2026-11-09T17:30:00+00:00"; the sitemap only needs the day
    ...products.map((product) => ({ loc: `${url.origin}/p/${product.slug}`, lastmod: product.updatedAt.slice(0, 10) })),
  ];

  return new Response(buildSitemap(urls), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
