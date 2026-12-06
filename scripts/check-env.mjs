// Revisa la configuración antes de compilar en Netlify (lo corre netlify.toml). Si falta algo, detiene la publicación.
// Uso local: npm run check:env
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PLACEHOLDER = /Lorem ipsum|\[Pendiente/;
const env = process.env;
const errors = [];

if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(env.SUPABASE_URL ?? '')) {
  errors.push('SUPABASE_URL debe ser la URL del proyecto (https://<id>.supabase.co).');
}
if (!env.SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
  errors.push('Falta SUPABASE_PUBLISHABLE_KEY (Supabase → Settings → API Keys → Publishable key).');
}
if (!env.SUPABASE_SECRET_KEY?.startsWith('sb_secret_')) {
  errors.push('Falta SUPABASE_SECRET_KEY (Supabase → Settings → API Keys → Secret key), como variable secreta en Netlify.');
}
if (!(env.ADMIN_EMAILS ?? '').split(',').some((email) => email.includes('@'))) {
  errors.push('ADMIN_EMAILS está vacío: nadie podría entrar al admin.');
}
// Anything prefixed VITE_ or PUBLIC_ ends up in the browser bundle, so a secret there would be public
for (const [name, value] of Object.entries(env)) {
  if (/^(VITE_|PUBLIC_)/.test(name) && value?.startsWith('sb_secret_')) {
    errors.push(`${name} contiene la clave secreta y quedaría visible en el navegador. Bórrala y usa SUPABASE_SECRET_KEY.`);
  }
}

const warnings = existsSync('src')
  ? readdirSync('src', { recursive: true })
      .map((file) => join('src', String(file)))
      .filter((path) => path.endsWith('.astro') && PLACEHOLDER.test(readFileSync(path, 'utf8')))
      .map((path) => `Texto de ejemplo (lorem o [Pendiente]) en ${path}`)
  : [];

console.log('Revisión de configuración\n');
for (const warning of warnings) console.log(`  ⚠ ${warning}`);
for (const error of errors) console.log(`  ✗ ${error}`);

if (errors.length > 0) {
  console.log(`\nPublicación detenida: ${errors.length} problema(s). Revisa DEPLOY.md.`);
  process.exit(1);
}
console.log(`\nConfiguración lista${warnings.length > 0 ? ' (revisa las advertencias)' : ''}.`);
