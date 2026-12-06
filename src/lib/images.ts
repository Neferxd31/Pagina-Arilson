import { SUPABASE_URL } from 'astro:env/client';

// Product photos live in the public "productos" bucket of Supabase Storage; products without photos show the logo
export function imageUrl(key: string): string {
  return key ? `${SUPABASE_URL}/storage/v1/object/public/productos/${key}` : '/logo.png';
}
