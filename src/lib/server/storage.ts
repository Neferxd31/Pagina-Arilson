import { getDb, STORAGE_BUCKET } from './supabase';

// Supabase Storage lists and deletes in pages; 1000 keeps every call well under its limits
const BATCH_SIZE = 1000;

export async function uploadProductImage(bytes: Uint8Array): Promise<string> {
  const key = `p/${crypto.randomUUID()}.jpg`;
  const { error } = await getDb().storage.from(STORAGE_BUCKET).upload(key, bytes, { contentType: 'image/jpeg', upsert: false });
  if (error) throw new Error(`Supabase Storage: ${error.message}`);
  return key;
}

export async function deleteProductImages(keys: string[]): Promise<void> {
  for (let start = 0; start < keys.length; start += BATCH_SIZE) {
    const { error } = await getDb().storage.from(STORAGE_BUCKET).remove(keys.slice(start, start + BATCH_SIZE));
    if (error) throw new Error(`Supabase Storage: ${error.message}`);
  }
}

export async function listProductImages(): Promise<{ key: string; uploaded: Date }[]> {
  const images: { key: string; uploaded: Date }[] = [];
  for (let offset = 0; ; offset += BATCH_SIZE) {
    const { data, error } = await getDb().storage.from(STORAGE_BUCKET).list('p', { limit: BATCH_SIZE, offset });
    if (error) throw new Error(`Supabase Storage: ${error.message}`);
    // Entries without a creation date are folders, not photos
    for (const file of data) if (file.created_at) images.push({ key: `p/${file.name}`, uploaded: new Date(file.created_at) });
    if (data.length < BATCH_SIZE) return images;
  }
}
