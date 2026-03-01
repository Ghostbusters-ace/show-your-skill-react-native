import Config from 'react-native-config';

const CLOUDINARY_CLOUD_NAME = Config.CLOUDINARY_CLOUD_NAME!;
const CLOUDINARY_UPLOAD_PRESET = Config.CLOUDINARY_UPLOAD_PRESET!;

type FileLike = { uri: string; type?: string; fileName?: string };

export type CloudinaryUploadResult = { url: string; public_id: string };

export async function uploadToCloudinary(file: FileLike, folder?: string): Promise<CloudinaryUploadResult> {
  const data = new FormData();
  data.append('file', { uri: file.uri, type: file.type || 'image/jpeg', name: file.fileName || 'upload.jpg' } as any);
  data.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  if (folder) data.append('folder', folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`;
  const res = await fetch(endpoint, { method: 'POST', body: data });
  const json = await res.json();

  if (!res.ok) throw new Error(json?.error?.message || 'Upload Cloudinary échoué');

  return { url: json.secure_url, public_id: json.public_id };
}