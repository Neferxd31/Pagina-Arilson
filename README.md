# EsencialesCol — tienda web

Catálogo con carrito que envía el pedido por WhatsApp, más panel de administración.
Corre en **Netlify** (páginas) con **Supabase** (base de datos, fotos y login del admin), ambos en plan gratis.

## Flujo

- **Cliente:** catálogo → producto (color + cantidad, limitado al stock) → carrito → datos de entrega → "Pedir por WhatsApp".
  Los precios por cantidad se aplican solos (cuentan todas las unidades del mismo producto, de cualquier color).
  El pedido queda guardado como *pendiente* y se abre WhatsApp con el mensaje armado.
- **Páginas:** Inicio (destacados, categorías, nuevos y ofertas), Productos (búsqueda, filtros, orden y paginación), Nosotros
  (incluye testimonios), Contacto y páginas legales.
- **Admin (`/admin`):** entra con correo y contraseña. Productos (fotos, colores con stock, precio, oferta, precio sugerido,
  precios por cantidad, textos de confianza, video), categorías, pedidos (al confirmar se descuenta el stock y al cancelar se
  devuelve), panel de resumen, registro de actividad y limpieza de fotos sin usar.
- **Seguridad:** usuario y contraseña de Supabase más lista de correos autorizados (`ADMIN_EMAILS`), verificación de origen en
  el admin, campo trampa contra bots, máximo 5 pedidos por hora por conexión y autorización de datos personales (Ley 1581).

## Desarrollo local

Crea un archivo `.env` en la raíz (nunca se sube a Git) con:

```
SUPABASE_URL=https://<id>.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
ADMIN_EMAILS=correo-del-admin@ejemplo.com
```

```bash
npm install
npm run dev        # http://localhost:4321 (el admin pide usuario y contraseña también en local)
npm test
```

## Comandos

| Comando | Para qué |
|---|---|
| `npm run admin:create` | Crea un usuario del admin o le cambia la contraseña. |
| `npm run db:backup` | Descarga una copia de la base en `backups/` (tiene datos de clientes: guárdala en un lugar seguro). |
| `npm run check:env` | Revisa que la configuración esté completa. Netlify lo corre antes de cada publicación. |

## Publicar

La guía paso a paso, con lista para marcar, está en **[DEPLOY.md](DEPLOY.md)**.

## Estructura

- `src/pages/`: cada archivo es una dirección de la web (`productos.astro` → `/productos`). `api/` son las acciones del servidor.
- `src/lib/`: la lógica sin diseño (precios, carrito, pedidos, validaciones). `src/lib/server/` solo corre en el servidor
  (conexión a Supabase con la clave secreta y fotos).
- `supabase/migrations/`: el esquema de la base de datos. `supabase/seed/catalog.json`: copia del catálogo original del proveedor
  (ya importado; las fotos viven en Supabase Storage).
- `scripts/`: los comandos de la tabla anterior.
