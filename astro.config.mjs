import { defineConfig, envField } from 'astro/config';
import netlify from '@astrojs/netlify';
import { cacheNetlify } from '@astrojs/netlify/cache';

// Páginas públicas en la caché de Netlify: menos consultas a Supabase y menos ejecuciones por visita.
// Cada cambio en el admin borra la etiqueta "store" (src/lib/admin-log.ts), así que los cambios se ven al instante;
// maxAge es solo el respaldo por si ese borrado fallara.
const STORE_CACHE = { maxAge: 60, swr: 300, tags: ['store'] };
const CACHED_ROUTES = ['/', '/productos', '/p/[slug]', '/nosotros', '/contacto', '/envios', '/terminos', '/privacidad', '/sitemap.xml'];

export default defineConfig({
  output: 'server',
  // Product photos are served straight from Supabase Storage, so no image transform service is needed
  adapter: netlify({ imageCDN: false, devFeatures: false }),
  session: false,
  cache: { provider: cacheNetlify() },
  routeRules: Object.fromEntries(CACHED_ROUTES.map((route) => [route, STORE_CACHE])),
  env: {
    schema: {
      // Public values: safe in the browser (the publishable key only reads what the database policies allow)
      SUPABASE_URL: envField.string({ context: 'client', access: 'public', url: true }),
      SUPABASE_PUBLISHABLE_KEY: envField.string({ context: 'server', access: 'public', startsWith: 'sb_publishable_' }),
      // Secrets: read only on the server at runtime, never bundled. Set them in Netlify → Environment variables
      SUPABASE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', startsWith: 'sb_secret_' }),
      ADMIN_EMAILS: envField.string({ context: 'server', access: 'secret', default: '' }),
    },
  },
});
