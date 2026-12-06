// Crea un usuario del admin (o le cambia la contraseña si ya existe). No hay registro público en la página:
// los administradores solo se crean con este comando.
// Uso: npm run admin:create   (pide el correo y la contraseña; lee las claves del entorno o de .env)
import { createInterface } from 'node:readline/promises';
import { createClient } from '@supabase/supabase-js';

const MIN_PASSWORD_LENGTH = 10;

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY?.startsWith('sb_secret_')) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SECRET_KEY (ver README).');
  process.exit(1);
}

const prompt = createInterface({ input: process.stdin, output: process.stdout });
const email = (await prompt.question('Correo del administrador: ')).trim().toLowerCase();

// Hide the password while it is typed
const write = prompt._writeToOutput.bind(prompt);
prompt._writeToOutput = (text) => write(text.includes('Contraseña') ? text : '*');
const password = await prompt.question(`Contraseña (mínimo ${MIN_PASSWORD_LENGTH} caracteres): `);
prompt.close();
console.log('');

if (!email.includes('@') || password.length < MIN_PASSWORD_LENGTH) {
  console.error('Correo inválido o contraseña muy corta.');
  process.exit(1);
}

const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const { data: list, error: listError } = await db.auth.admin.listUsers({ perPage: 1000 });
if (listError) throw new Error(listError.message);

const existing = list.users.find((user) => user.email?.toLowerCase() === email);
const { error } = existing
  ? await db.auth.admin.updateUserById(existing.id, { password })
  : await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) throw new Error(error.message);

console.log(existing ? `Contraseña actualizada para ${email}.` : `Usuario creado: ${email}.`);
console.log('Recuerda: el correo también debe estar en ADMIN_EMAILS (Netlify → Environment variables) para entrar al admin.');
