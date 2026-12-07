import type { APIRoute } from 'astro';
import { deleteProductImages } from '../../../../lib/server/storage';
import { getDb } from '../../../../lib/server/supabase';
import { recordAdminChange } from '../../../../lib/admin-log';
import { deleteProduct, getProductById, listCategories, updateProduct } from '../../../../lib/db';
import { validateProductInput } from '../../../../lib/product-input';

const notFound = () => Response.json({ errors: ['El producto no existe.'] }, { status: 404 });

export const PUT: APIRoute = async (context) => {
  const id = Number(context.params.id);
  const current = await getProductById(getDb(), id);
  if (!current) return notFound();

  const categories = await listCategories(getDb());
  const validation = validateProductInput(
    await context.request.json().catch(() => null),
    categories.map((category) => category.slug),
  );
  if (!validation.ok) return Response.json({ errors: validation.errors }, { status: 400 });
  if (validation.value.comboItems.includes(id)) {
    return Response.json({ errors: ['Un combo no puede incluirse a sí mismo.'] }, { status: 400 });
  }

  await updateProduct(getDb(), id, validation.value);
  await recordAdminChange(context, 'product.update', validation.value.title);

  // Free storage space from photos the admin removed in this edit
  const removedImages = current.images.filter((key) => !validation.value.images.includes(key));
  if (removedImages.length > 0) await deleteProductImages(removedImages);

  return Response.json({ id });
};

export const DELETE: APIRoute = async (context) => {
  const id = Number(context.params.id);
  const current = await getProductById(getDb(), id);
  if (!current) return notFound();

  await deleteProduct(getDb(), id);
  await recordAdminChange(context, 'product.delete', current.title);
  if (current.images.length > 0) await deleteProductImages(current.images);

  return Response.json({ id });
};
