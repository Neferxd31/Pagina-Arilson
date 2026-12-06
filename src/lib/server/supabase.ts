import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AstroCookies } from 'astro';
import { SUPABASE_URL } from 'astro:env/client';
import { SUPABASE_PUBLISHABLE_KEY, getSecret } from 'astro:env/server';

let adminClient: SupabaseClient | null = null;

// Server-only client with the secret key: reads and writes everything, bypassing the database policies.
// Never import this from code that runs in the browser.
export function getDb(): SupabaseClient {
  adminClient ??= createClient(SUPABASE_URL, getSecret('SUPABASE_SECRET_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClient;
}

// Client for the admin login: keeps the Supabase session in HttpOnly cookies that page scripts cannot read
export function getAuthClient(request: Request, cookies: AstroCookies): SupabaseClient {
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: { httpOnly: true, secure: import.meta.env.PROD, sameSite: 'lax', path: '/' },
    cookies: {
      getAll: () => parseCookieHeader(request.headers.get('cookie') ?? '').map(({ name, value }) => ({ name, value: value ?? '' })),
      setAll: (list) => list.forEach(({ name, value, options }) => cookies.set(name, value, options)),
    },
  });
}

export const STORAGE_BUCKET = 'productos';
