// Restricts what the browser may load: our own files, Google Fonts, product photos from Supabase Storage
// and the TikTok/Instagram video embeds. 'unsafe-inline' is needed because Astro inlines small scripts and styles.
function contentSecurityPolicy(imageOrigin: string): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    `img-src 'self' data: ${imageOrigin}`,
    "connect-src 'self'",
    'frame-src https://www.tiktok.com https://www.instagram.com',
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}

export function applySecurityHeaders(headers: Headers, options: { isDev: boolean; isHttps: boolean; imageOrigin: string }): void {
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');

  // The dev server injects its own inline scripts and websockets, so the CSP only runs in the built site
  if (!options.isDev) headers.set('Content-Security-Policy', contentSecurityPolicy(options.imageOrigin));
  if (options.isHttps) headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

// Admin actions only run when the browser says they come from our own pages (blocks requests forged by other sites)
export function isSameOriginRequest(method: string, originHeader: string | null, expectedOrigin: string): boolean {
  if (SAFE_METHODS.includes(method.toUpperCase())) return true;
  return originHeader === expectedOrigin;
}
