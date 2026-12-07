declare namespace App {
  interface Locals {
    // Email of the logged-in admin, set by src/middleware.ts on /admin and /api/admin routes
    adminEmail?: string;
    // Editable page texts, loaded once per request by src/lib/server/site-content.ts
    siteContent?: Promise<import('./lib/content').SiteContent>;
  }
}
