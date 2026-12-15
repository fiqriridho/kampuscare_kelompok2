const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_STORAGE_BUCKET,
} = require('./env');

const localUploadRoot = path.join(__dirname, '../../uploads');

function isSupabaseStorageConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

function resolveExtension(originalName, mimeType) {
  const extFromName = path.extname(originalName || '').toLowerCase();
  if (extFromName && ['.jpg', '.jpeg', '.png', '.webp'].includes(extFromName)) {
    return extFromName;
  }
  if (mimeType === 'image/png') return '.png';
  if (mimeType === 'image/webp') return '.webp';
  return '.jpg';
}

/**
 * Mengunggah buffer gambar ke Supabase Storage (bucket publik),
 * atau fallback ke folder lokal backend/uploads jika kredensial Storage belum diset.
 */
async function uploadImageToStorage({
  buffer,
  mimeType = 'image/jpeg',
  originalName = 'photo.jpg',
  folder = 'reports',
}) {
  const ext = resolveExtension(originalName, mimeType);
  const fileName = `${folder}-${Date.now()}-${crypto.randomUUID()}${ext}`;

  if (isSupabaseStorageConfigured()) {
    const objectPath = `${folder}/${fileName}`;
    const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(
      SUPABASE_STORAGE_BUCKET
    )}/${objectPath}`;

    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        'Content-Type': mimeType || 'image/jpeg',
        'x-upsert': 'true',
      },
      body: buffer,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(
        `Gagal mengunggah foto ke Supabase Storage (${response.status}): ${errorText || response.statusText}`
      );
    }

    return `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/${objectPath}`;
  }

  fs.mkdirSync(localUploadRoot, { recursive: true });
  const localPath = path.join(localUploadRoot, fileName);
  await fs.promises.writeFile(localPath, buffer);
  return `/uploads/${fileName}`;
}

/**
 * Menghapus file dari Supabase Storage atau disk lokal saat rollback transaksi gagal.
 */
async function deleteImageFromStorage(fileUrl) {
  if (!fileUrl) return;

  try {
    const publicPrefix = `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/`;
    if (isSupabaseStorageConfigured() && fileUrl.startsWith(publicPrefix)) {
      const objectPath = fileUrl.slice(publicPrefix.length);
      const deleteUrl = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(
        SUPABASE_STORAGE_BUCKET
      )}/${objectPath}`;

      await fetch(deleteUrl, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          apikey: SUPABASE_SERVICE_ROLE_KEY,
        },
      });
      return;
    }

    if (fileUrl.startsWith('/uploads/')) {
      const fileName = path.basename(fileUrl);
      const localPath = path.join(localUploadRoot, fileName);
      if (fs.existsSync(localPath)) {
        await fs.promises.unlink(localPath);
      }
    }
  } catch (err) {
    console.error('[Storage Cleanup Error]', err.message);
  }
}

module.exports = {
  localUploadRoot,
  isSupabaseStorageConfigured,
  uploadImageToStorage,
  deleteImageFromStorage,
};
