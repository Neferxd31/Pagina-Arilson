import { describe, expect, it } from 'vitest';
import { applySecurityHeaders } from '../src/lib/security';

const imageOrigin = 'https://proyecto.supabase.co';

describe('applySecurityHeaders', () => {
  it('sets the protective headers on the published site', () => {
    const headers = new Headers();
    applySecurityHeaders(headers, { isDev: false, isHttps: true, imageOrigin });

    expect(headers.get('X-Frame-Options')).toBe('DENY');
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('Strict-Transport-Security')).toContain('max-age=31536000');
    const csp = headers.get('Content-Security-Policy')!;
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain(`img-src 'self' data: ${imageOrigin}`);
    expect(csp).not.toContain('challenges.cloudflare.com');
  });

  it('skips the CSP in local development and HSTS without https', () => {
    const headers = new Headers();
    applySecurityHeaders(headers, { isDev: true, isHttps: false, imageOrigin });

    expect(headers.get('X-Frame-Options')).toBe('DENY');
    expect(headers.get('Content-Security-Policy')).toBeNull();
    expect(headers.get('Strict-Transport-Security')).toBeNull();
  });
});
