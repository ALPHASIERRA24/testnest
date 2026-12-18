import crypto from 'node:crypto';
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from '@testnest/shared';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

export function isCloudinaryConfigured(): boolean {
  const name = env.CLOUDINARY_CLOUD_NAME;
  const key = env.CLOUDINARY_API_KEY;
  const secret = env.CLOUDINARY_API_SECRET;

  if (!name || !key || !secret) return false;
  if (key.includes('<') || key.includes('>') || secret.includes('<') || secret.includes('>')) {
    return false;
  }
  return true;
}

export interface SignedUploadPayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
  uploadUrl: string;
  resourceType: 'image' | 'video';
  maxFileSizeBytes: number;
}

export function createCloudinarySignature(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto.createHash('sha1').update(`${toSign}${apiSecret}`).digest('hex');
}

export function signCloudinaryUpload(
  userId: string,
  resourceType: 'image' | 'video',
): SignedUploadPayload {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      503,
      'CLOUDINARY_NOT_CONFIGURED',
      'Cloudinary media uploads are not configured yet',
    );
  }

  const cloudName = env.CLOUDINARY_CLOUD_NAME!;
  const apiKey = env.CLOUDINARY_API_KEY!;
  const apiSecret = env.CLOUDINARY_API_SECRET!;

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `testnest/ideas/${userId}`;
  const signature = createCloudinarySignature({ folder, timestamp }, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
    resourceType,
    maxFileSizeBytes: resourceType === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES,
  };
}
