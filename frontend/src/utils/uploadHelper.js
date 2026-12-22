import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { getApiBaseUrl } from '../constants/api';
import { getAuthToken } from '../services/tokenStorage';
import { ApiError } from '../services/apiClient';
import authHandler from '../services/authHandler';
import logger from './logger';

const UPLOAD_TIMEOUT_MS = 60000;
const UPLOAD_TIMEOUT_MESSAGE = 'Upload waktu habis. Periksa koneksi lalu coba lagi.';

const toStringParams = (parameters) => {
  const stringParams = {};
  for (const [key, value] of Object.entries(parameters)) {
    if (value !== null && value !== undefined) {
      stringParams[key] = String(value);
    }
  }
  return stringParams;
};

const throwForStatus = (status, data) => {
  if (status === 401) {
    authHandler.emit401();
  }
  throw new ApiError(data?.error || `Upload gagal dengan status ${status}`, status, data);
};

/**
 * Upload multipart foto laporan.
 *
 * - Native (Android/iOS): `expo-file-system/legacy` createUploadTask (OkHttp / NSURLSession)
 *   dengan timeout 60 detik. TIDAK ada fallback FormData: bila upload native gagal setelah
 *   server menerima sebagian data, mengulang lewat jalur lain berisiko membuat laporan ganda.
 * - Web: foto dibaca ke base64 dan dikirim sebagai JSON dengan AbortController 60 detik.
 */
export async function uploadMultipartFile({
  endpoint,
  photoUri,
  fieldName = 'photo',
  parameters = {},
  defaultFileName = 'photo.jpg',
}) {
  if (!photoUri) {
    throw new ApiError('Foto wajib dilampirkan.', 400);
  }

  const baseUrl = getApiBaseUrl();
  const fullUrl = endpoint.startsWith('http') ? endpoint : `${baseUrl}${endpoint}`;
  const token = await getAuthToken();

  const uriParts = photoUri.split('.');
  const ext = (uriParts[uriParts.length - 1] || 'jpg').toLowerCase().split('?')[0];
  const mimeType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  const fileName = defaultFileName.endsWith(`.${ext}`) ? defaultFileName : `${defaultFileName}.${ext}`;

  if (Platform.OS !== 'web') {
    const headers = { Accept: 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const task = FileSystem.createUploadTask(fullUrl, photoUri, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName,
      mimeType,
      headers,
      parameters: toStringParams(parameters),
    });

    let didTimeout = false;
    const timer = setTimeout(() => {
      didTimeout = true;
      task.cancelAsync().catch(() => {});
    }, UPLOAD_TIMEOUT_MS);

    let result;
    try {
      result = await task.uploadAsync();
    } catch (error) {
      if (didTimeout) {
        throw new ApiError(UPLOAD_TIMEOUT_MESSAGE, 408);
      }
      logger.warn('[uploadMultipartFile] Upload native gagal:', error);
      throw new ApiError('Upload gagal. Periksa koneksi lalu coba lagi.', 0);
    } finally {
      clearTimeout(timer);
    }

    // Dibatalkan oleh timer: uploadAsync resolve tanpa hasil.
    if (!result) {
      throw new ApiError(UPLOAD_TIMEOUT_MESSAGE, 408);
    }

    let data = {};
    try {
      data = JSON.parse(result.body);
    } catch {
      data = { message: result.body };
    }

    if (result.status >= 200 && result.status < 300) {
      return data;
    }
    return throwForStatus(result.status, data);
  }

  // Web: base64 JSON
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  try {
    let photoDataUrl;
    try {
      const photoResponse = await fetch(photoUri, { signal: controller.signal });
      const photoBlob = await photoResponse.blob();
      photoDataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(photoBlob);
      });
    } catch (error) {
      if (controller.signal.aborted) {
        throw new ApiError(UPLOAD_TIMEOUT_MESSAGE, 408);
      }
      throw new ApiError(
        'Foto laporan tidak dapat dibaca oleh browser. Ambil ulang atau pilih foto lain.',
        400,
        { cause: error instanceof Error ? error.message : String(error) }
      );
    }

    let response;
    try {
      response = await fetch(fullUrl, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...parameters,
          photo_base64: photoDataUrl,
          photo_name: fileName,
        }),
        signal: controller.signal,
      });
    } catch (error) {
      if (controller.signal.aborted) {
        throw new ApiError(UPLOAD_TIMEOUT_MESSAGE, 408);
      }
      logger.warn('[uploadMultipartFile] Upload web gagal:', error);
      throw new ApiError('Upload gagal. Periksa koneksi lalu coba lagi.', 0);
    }

    const resData = await response.json().catch(() => ({}));
    if (!response.ok) {
      return throwForStatus(response.status, resData);
    }
    return resData;
  } finally {
    clearTimeout(timer);
  }
}
