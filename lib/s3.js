import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import fs from 'fs';
import path from 'path';

/**
 * S3 / Cloudflare R2 Client Configuration
 * Works seamlessly with AWS S3, Cloudflare R2, Wasabi, or MinIO.
 */
const s3Client = new S3Client({
  region: process.env.S3_REGION || 'auto',
  endpoint: process.env.S3_ENDPOINT || undefined, // Required for Cloudflare R2
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
  },
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'athlolink-media';
const CDN_DOMAIN = process.env.NEXT_PUBLIC_CDN_DOMAIN || '';

// Local vault storage directory for offline development or sandbox testing
const LOCAL_VAULT_DIR = path.resolve(process.cwd(), '.vault_storage');

/**
 * Generate a secure presigned upload URL for direct client-to-bucket uploads.
 */
export async function getPresignedUploadUrl({ key, contentType, expiresInSeconds = 900 }) {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });
  const publicUrl = CDN_DOMAIN
    ? `${CDN_DOMAIN.replace(/\/$/, '')}/${key}`
    : `https://${BUCKET_NAME}.s3.${process.env.S3_REGION || 'us-east-1'}.amazonaws.com/${key}`;

  return {
    uploadUrl,
    key,
    publicUrl,
    expiresInSeconds,
  };
}

export async function uploadPublicImage({ key, buffer, contentType }) {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME, Key: key, Body: buffer, ContentType: contentType,
    CacheControl: 'public, max-age=31536000, immutable',
  });
  try {
    await s3Client.send(command);
  } catch (err) {
    if (process.env.NODE_ENV === 'production') throw err;
    const localPath = path.resolve(process.cwd(), 'public', 'uploads', ...key.split('/'));
    fs.mkdirSync(path.dirname(localPath), { recursive: true });
    fs.writeFileSync(localPath, buffer);
    return `/uploads/${key}`;
  }
  return CDN_DOMAIN
    ? `${CDN_DOMAIN.replace(/\/$/, '')}/${key}`
    : `https://${BUCKET_NAME}.s3.${process.env.S3_REGION || 'us-east-1'}.amazonaws.com/${key}`;
}

/**
 * Generate a signed read URL for private KYC documents & biometric selfies.
 */
export async function getPrivateDownloadUrl({ key, expiresInSeconds = 300 }) {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });

  return getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });
}

/**
 * Upload an encrypted buffer directly to the S3/R2 Vault.
 * Falls back to local encrypted storage in dev/offline mode.
 *
 * @param {Object} options
 * @param {string} options.key - Vault object key (e.g., 'kyc-vault/uuid/passport.enc')
 * @param {Buffer} options.buffer - AES-256 encrypted binary buffer
 * @param {string} [options.contentType='application/octet-stream']
 * @param {Object} [options.metadata={}]
 */
export async function uploadVaultBuffer({ key, buffer, contentType = 'application/octet-stream', metadata = {} }) {
  try {
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      Metadata: metadata,
      ServerSideEncryption: 'AES256', // S3 standard encryption in addition to envelope crypto
    });

    await s3Client.send(command);
    return { key, storage: 's3' };
  } catch (err) {
    // Graceful offline development fallback
    if (process.env.NODE_ENV !== 'production') {
      const localFilePath = path.join(LOCAL_VAULT_DIR, key.replace(/\//g, path.sep));
      fs.mkdirSync(path.dirname(localFilePath), { recursive: true });
      fs.writeFileSync(localFilePath, buffer);
      console.warn(`⚠️ [S3 Vault]: S3 unreachable (${err.message}). Stored encrypted envelope locally at: ${localFilePath}`);
      return { key, storage: 'local_fallback', localPath: localFilePath };
    }
    throw err;
  }
}

/**
 * Download an encrypted buffer from the S3/R2 Vault.
 *
 * @param {Object} options
 * @param {string} options.key - Vault object key
 * @returns {Promise<Buffer>}
 */
export async function downloadVaultBuffer({ key }) {
  try {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const response = await s3Client.send(command);
    const chunks = [];
    for await (const chunk of response.Body) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  } catch (err) {
    // Check local fallback directory if in development
    if (process.env.NODE_ENV !== 'production') {
      const localFilePath = path.join(LOCAL_VAULT_DIR, key.replace(/\//g, path.sep));
      if (fs.existsSync(localFilePath)) {
        return fs.readFileSync(localFilePath);
      }
    }
    throw err;
  }
}

/**
 * Permanently delete a document from the vault (GDPR Right to Be Forgotten).
 */
export async function deleteVaultObject({ key }) {
  try {
    const command = new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });
    await s3Client.send(command);
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      const localFilePath = path.join(LOCAL_VAULT_DIR, key.replace(/\//g, path.sep));
      if (fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath);
      }
      return;
    }
    throw err;
  }
}
