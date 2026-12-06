// ADMIN_EMAILS (variable de entorno): correos separados por coma. Vacío = nadie entra al admin,
// aunque tenga usuario en Supabase. Es el segundo candado además de la contraseña.
export function parseAdminEmails(value: string): string[] {
  return value
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.includes('@'));
}

export function isAllowedAdmin(email: string | null | undefined, allowedEmails: string[]): boolean {
  if (!email) return false;
  return allowedEmails.includes(email.trim().toLowerCase());
}

// Only same-site relative paths are allowed after login, so the login form can't send users to another site
export function safeRedirectPath(value: string | null): string {
  if (!value || !value.startsWith('/admin') || value.startsWith('//')) return '/admin';
  return value;
}
