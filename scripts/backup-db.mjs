// Descarga una copia de todas las tablas de la tienda en backups/respaldo-AAAA-MM-DD-HHMM.json
// Los respaldos tienen datos de clientes: nunca se suben a Git (ver .gitignore) y deben guardarse en un lugar seguro.
// Uso: npm run db:backup   (lee SUPABASE_URL y SUPABASE_SECRET_KEY del entorno o de .env)
import { mkdirSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const TABLES = ['categories', 'products', 'variants', 'orders', 'activity_log'];
const PAGE_SIZE = 1000;

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY?.startsWith('sb_secret_')) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SECRET_KEY (ver README).');
  process.exit(1);
}

const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const backup = {};

for (const table of TABLES) {
  backup[table] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await db.from(table).select('*').order('id').range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    backup[table].push(...data);
    if (data.length < PAGE_SIZE) break;
  }
}

const stamp = new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '');
const output = `backups/respaldo-${stamp}.json`;
mkdirSync('backups', { recursive: true });
writeFileSync(output, JSON.stringify(backup, null, 2));
console.log(`Respaldo guardado en ${output} (${TABLES.map((table) => `${backup[table].length} ${table}`).join(', ')})`);
