import type { APIRoute } from 'astro';
import { recordAdminChange } from '../../../../lib/admin-log';
import { findOrphanImages } from '../../../../lib/admin-products';
import { listUsedImageKeys } from '../../../../lib/db';
import { deleteProductImages, listProductImages } from '../../../../lib/server/storage';
import { getDb } from '../../../../lib/server/supabase';

export const POST: APIRoute = async (context) => {
  const [usedKeys, images] = await Promise.all([listUsedImageKeys(getDb()), listProductImages()]);
  const orphans = findOrphanImages(images, usedKeys, new Date());

  await deleteProductImages(orphans);
  if (orphans.length > 0) await recordAdminChange(context, 'images.cleanup', `${orphans.length} foto(s)`);
  return Response.json({ deleted: orphans.length });
};
