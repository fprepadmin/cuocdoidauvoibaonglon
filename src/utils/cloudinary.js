import { stationStore } from '../services/store';

/**
 * Upload an image file to Cloudinary using unsigned upload preset
 * @param {File|Blob} file 
 * @returns {Promise<string>} Secure URL of uploaded image
 */
export async function uploadToCloudinary(file) {
  const config = stationStore.getCloudinaryConfig();
  const cloudName = config.cloudName || 'de1osc5cg';
  const uploadPreset = config.uploadPreset || 'my-first-lens';

  if (!cloudName || !uploadPreset) {
    throw new Error('Chưa cấu hình Cloud Name hoặc Upload Preset!');
  }

  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(url, {
    method: 'POST',
    body: formData
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData.error?.message || `Lỗi tải ảnh lên Cloudinary (${response.status})`;
    throw new Error(message);
  }

  const data = await response.json();
  return data.secure_url;
}
