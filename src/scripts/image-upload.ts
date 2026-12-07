// Browser-side: photos are shrunk to JPEG before upload so they load fast and fit the 3 MB limit
const MAX_IMAGE_SIDE = 1200;
const JPEG_QUALITY = 0.8;

async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext('2d')!;
  // White background so transparent PNGs don't turn black as JPEG
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('compress failed'))), 'image/jpeg', JPEG_QUALITY);
  });
}

// Returns the storage key of the uploaded photo
export async function uploadImage(file: File): Promise<string> {
  const blob = await compressImage(file);
  const response = await fetch('/api/admin/upload', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
  const result = (await response.json()) as { key?: string; error?: string };
  if (!response.ok || !result.key) throw new Error(result.error ?? 'upload failed');
  return result.key;
}
