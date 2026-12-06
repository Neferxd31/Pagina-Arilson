# Guía de publicación (Netlify + Supabase)

Lista para marcar de principio a fin. El código ya está listo: aquí solo se crea la base, se copian claves y se publica.

---

## Fase 1: Base de datos en Supabase (una sola vez)

1. [ ] Supabase → tu proyecto → **SQL Editor** → *New query* → pegar todo el archivo
   `supabase/migrations/20261201000000_store.sql` → **Run**. Crea las tablas, los permisos, las funciones y el bucket de fotos.
   No toca la tabla vieja `esencialescol_catalog`.
2. [ ] Authentication → Sign In / Providers → **Email**: desactivar *Allow new users to sign up*. Así nadie puede crearse una
   cuenta; los administradores solo se crean con `npm run admin:create`.
3. [x] Catálogo real importado (61 productos con sus fotos en Supabase Storage). Cada producto entró con **stock 10**
   porque el catálogo del proveedor no trae inventario: Arilson debe ajustarlo en el admin. HK-11 PRO MAX y T2000 ULTRA MAX
   no se importaron por no tener precio: se crean a mano desde el admin.
4. [ ] Crear el usuario de Arilson (pide correo y contraseña):
   ```bash
   npm run admin:create
   ```

## Fase 2: Variables en Netlify

Netlify → el sitio → Site configuration → **Environment variables** → *Add a variable*:

| Variable | Valor | ¿Secreta? |
|---|---|---|
| `SUPABASE_SECRET_KEY` | Supabase → Settings → API Keys → Secret key (`sb_secret_...`) | **Sí** (marcar "Contains secret values") |
| `ADMIN_EMAILS` | Correos que pueden entrar al admin, separados por coma | Sí |

`SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` ya están en `netlify.toml` porque son públicas.

**Nunca** pongas la clave secreta en una variable que empiece por `VITE_` o `PUBLIC_`: quedaría visible en el navegador.
`npm run check:env` detiene la publicación si pasa.

## Fase 3: Publicar y verificar

1. [ ] Unir la rama a `main` (Netlify publica desde `main`). Netlify compila solo; si falta una variable, el build se detiene
   y dice cuál.
2. [ ] Verificar en la página publicada:
   - [ ] Inicio, productos (con fotos), nosotros, contacto y páginas legales abren bien.
   - [ ] `/admin` lleva a la página de ingreso. Con una contraseña incorrecta no entra.
   - [ ] Con el usuario de Arilson entra; "Cerrar sesión" funciona.
   - [ ] Editar un producto (precio, stock, foto): el cambio se ve en la tienda de inmediato.
   - [ ] Pedido de prueba: llega a WhatsApp con el total correcto; luego cancelarlo en `/admin/pedidos`.
   - [ ] Comprar 3 unidades de un producto con precios por cantidad: el carrito y WhatsApp muestran el precio de 3.
3. [ ] Cuando todo funcione: **regenerar la clave secreta** en Supabase (Settings → API Keys) porque circuló por chat, y
   actualizarla en Netlify y en tu `.env`.

## Fase 4: Contenido real

- [ ] Testimonios reales en `src/pages/nosotros.astro` y horario en `src/pages/contacto.astro`.
- [ ] Textos legales (`privacidad`, `terminos`, `envios`): completar lo marcado `[Pendiente]` y quitar el aviso de borrador en
      `src/layouts/LegalLayout.astro`. `npm run check:env` los lista como advertencia.

## Fase 5: Dominio (cuando se compre)

1. [ ] Netlify → Domain management → *Add a domain* y seguir las instrucciones de DNS (el certificado HTTPS es automático).
2. [ ] Nada más: la página y el login funcionan con cualquier dominio.

## Fase 6: Limpieza (opcional)

- [ ] Cuando la tienda nueva esté publicada, borrar la tabla vieja `esencialescol_catalog` en Supabase (Table Editor).

---

## Mantenimiento

- **Respaldo semanal:** `npm run db:backup` (queda en `backups/`, que nunca se sube a Git).
- **Plan gratis de Supabase:** si el proyecto pasa 7 días sin ninguna visita, se pausa; se reactiva desde el panel de Supabase.
  Con la tienda recibiendo visitas no ocurre.
- **Cambios en la base de datos:** crear un archivo nuevo en `supabase/migrations/` (nunca editar uno ya aplicado) y ejecutarlo
  en el SQL Editor **antes** de publicar el código que lo usa.
- **Volver a una versión anterior** si algo sale mal: Netlify → Deploys → elegir un deploy anterior → *Publish deploy*.
