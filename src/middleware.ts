import { defineMiddleware } from 'astro:middleware';
import { SUPABASE_URL } from 'astro:env/client';
import { getSecret } from 'astro:env/server';
import { isAllowedAdmin, parseAdminEmails } from './lib/auth';
import { applySecurityHeaders, isSameOriginRequest } from './lib/security';
import { getAuthClient } from './lib/server/supabase';

const LOGIN_PATH = '/admin/login';

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin/');
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const isAdmin = isAdminPath(pathname) || pathname.startsWith('/api/auth/');

  if (isAdmin) {
    const { method, headers } = context.request;
    if (!isSameOriginRequest(method, headers.get('origin'), context.url.origin)) {
      return new Response('Solicitud no permitida', { status: 403 });
    }
  }

  if (isAdminPath(pathname) && pathname !== LOGIN_PATH) {
    // getUser() asks Supabase to validate the session token, so a forged or expired cookie never gets in
    const { data } = await getAuthClient(context.request, context.cookies).auth.getUser();
    const email = data.user?.email;

    if (!isAllowedAdmin(email, parseAdminEmails(getSecret('ADMIN_EMAILS') ?? ''))) {
      if (pathname.startsWith('/api/')) return new Response('No autorizado', { status: 401 });
      return context.redirect(`${LOGIN_PATH}?next=${encodeURIComponent(pathname + context.url.search)}`);
    }
    context.locals.adminEmail = email!;
  }

  const response = await next();
  applySecurityHeaders(response.headers, {
    isDev: import.meta.env.DEV,
    isHttps: context.url.protocol === 'https:',
    imageOrigin: new URL(SUPABASE_URL).origin,
  });
  if (isAdmin) response.headers.set('Cache-Control', 'no-store');
  return response;
});
