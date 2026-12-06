declare namespace App {
  interface Locals {
    // Email of the logged-in admin, set by src/middleware.ts on /admin and /api/admin routes
    adminEmail?: string;
  }
}
