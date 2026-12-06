import type { APIRoute } from 'astro';
import { getDb } from '../../../../lib/server/supabase';
import { recordAdminChange } from '../../../../lib/admin-log';
import { createProduct, listCategories } from '../../../../lib/db';
import { validateProductInput } from '../../../../lib/product-input';

export const POST: APIRoute = async (context) => {
  const categories = await listCategories(getDb());
  const validation = validateProductInput(
    await context.request.json().catch(() => null),
    categories.map((category) => category.slug),
  );
  if (!validation.ok) return Response.json({ errors: validation.errors }, { status: 400 });

  const id = await createProduct(getDb(), validation.value);
  await recordAdminChange(context, 'product.create', validation.value.title);
  return Response.json({ id }, { status: 201 });
};
