import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { isAllowedAdmin, parseAdminEmails, safeRedirectPath } from '../../../lib/auth';
import { getAuthClient } from '../../../lib/server/supabase';

// Same message for every failure so nobody can tell which emails have an account
const INVALID = Response.json({ error: 'Correo o contraseña incorrectos.' }, { status: 401 });

export const POST: APIRoute = async ({ request, cookies }) => {
  const body = (await request.json().catch(() => null)) as { email?: unknown; password?: unknown; next?: unknown } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password || email.length > 200 || password.length > 200) return INVALID.clone();

  const supabase = getAuthClient(request, cookies);
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return INVALID.clone();

  // Una cuenta de Supabase que no está en ADMIN_EMAILS no entra al admin aunque la contraseña sea correcta
  if (!isAllowedAdmin(data.user.email, parseAdminEmails(getSecret('ADMIN_EMAILS') ?? ''))) {
    await supabase.auth.signOut();
    return INVALID.clone();
  }

  return Response.json({ redirect: safeRedirectPath(typeof body?.next === 'string' ? body.next : null) });
};
