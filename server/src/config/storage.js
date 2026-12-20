import { env } from './env.js';

/**
 * Storage provider abstraction.
 * Defaults to local disk storage (private payment-proofs served only to authenticated admins,
 * public product uploads served via /uploads/products).
 * Ready for Cloudinary when CLOUDINARY_* credentials are configured in .env.
 */
export function getStorageMeta(filename, folder) {
  if (env.storageProvider === 'cloudinary' && env.cloudinary.cloudName && env.cloudinary.apiKey) {
    return {
      provider: 'cloudinary',
      path: `https://res.cloudinary.com/${env.cloudinary.cloudName}/image/upload/${folder}/${filename}`,
    };
  }
  return {
    provider: 'local',
    path: folder === 'payment-proofs' ? `/api/admin/payment-proofs/${filename}` : `/uploads/products/${filename}`,
  };
}
