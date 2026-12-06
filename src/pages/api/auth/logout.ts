import type { APIRoute } from 'astro';
import { getAuthClient } from '../../../lib/server/supabase';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  await getAuthClient(request, cookies).auth.signOut();
  return redirect('/admin/login', 303);
};
