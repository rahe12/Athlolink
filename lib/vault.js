import crypto from 'crypto';
import { query } from './db.js';

/**
 * ATHLOLINK ENTERPRISE CRYPTOGRAPHIC VAULT
 *
 * Implements AES-256-GCM Envelope Encryption for PII, Passports, and KYC Documents.
 * Zero-plaintext retention: All sensitive identification numbers are indexed deterministically
 * via HMAC-SHA256 Blind Indexing with a Pepper Key to prevent duplicate fraud.
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits recommended for AES-GCM
const TAG_LENGTH = 16; // 128 bits authentication tag
const ENVELOPE_MAGIC = Buffer.from('ALV1', 'utf8'); // 4-byte envelope header

/**
 * Resolve 256-bit (32 bytes) master key from environment or deterministic dev fallback
 */
function getMasterKey() {
  const envKey = process.env.VAULT_MASTER_KEY;
  if (envKey) {
    if (envKey.length === 64) {
      return Buffer.from(envKey, 'hex');
    }
    // Hash key if provided as arbitrary string to guarantee 32 bytes
    return crypto.createHash('sha256').update(envKey).digest();
  }

  // Development fallback with explicit security warning
  if (process.env.NODE_ENV !== 'production') {
    return crypto
      .createHash('sha256')
      .update('athlolink_development_master_key_do_not_use_in_prod_2026')
      .digest();
  }

  throw new Error('FATAL SECURITY ERROR: VAULT_MASTER_KEY is not configured in production environment.');
}

/**
 * Resolve Pepper Key for blind indexing PII numbers
 */
function getBlindIndexPepper() {
  if (!process.env.VAULT_BLIND_INDEX_PEPPER && process.env.NODE_ENV === 'production') {
    throw new Error('VAULT_BLIND_INDEX_PEPPER must be configured in production.');
  }
  return (
    process.env.VAULT_BLIND_INDEX_PEPPER ||
    'athlolink_pii_blind_index_pepper_secret_dev_2026'
  );
}

/**
 * Compute Deterministic Blind Index for Document Numbers (Passport, National ID, etc.)
 *
 * Strips whitespace, hyphens, and casing, then computes HMAC-SHA256.
 * Resulting 64-character hex allows indexing and duplicate detection (UNIQUE constraint)
 * without ever persisting plaintext identity numbers in the database.
 *
 * @param {string} rawDocNumber - Raw national ID or passport number
 * @returns {string} 64-character hex hash
 */
export function computeBlindIndex(rawDocNumber) {
  if (!rawDocNumber || typeof rawDocNumber !== 'string') {
    throw new Error('Valid rawDocNumber is required to compute blind index');
  }

  const normalized = rawDocNumber.trim().toUpperCase().replace(/[\s\-_.]/g, '');
  return crypto
    .createHmac('sha256', getBlindIndexPepper())
    .update(normalized)
    .digest('hex');
}

/**
 * Mask PII for safe display in interfaces (e.g., 'RW-199880-X' -> 'RW••••-X')
 *
 * @param {string} str
 * @param {number} [visibleStart=2]
 * @param {number} [visibleEnd=3]
 * @returns {string}
 */
export function maskPII(str, visibleStart = 2, visibleEnd = 3) {
  if (!str || typeof str !== 'string') return '';
  const clean = str.trim();
  if (clean.length <= visibleStart + visibleEnd) {
    return '••••••••';
  }
  const start = clean.slice(0, visibleStart);
  const end = clean.slice(-visibleEnd);
  return `${start}${'•'.repeat(Math.max(4, clean.length - visibleStart - visibleEnd))}${end}`;
}

/**
 * Encrypt a Binary Buffer (PDF, JPEG, PNG, MP4) using AES-256-GCM
 *
 * Produces a self-contained envelope buffer containing:
 * [MAGIC: 4 bytes ('ALV1')] + [IV: 12 bytes] + [TAG: 16 bytes] + [CIPHERTEXT: N bytes]
 *
 * @param {Buffer|Uint8Array} fileBuffer
 * @param {string|Buffer} [aad=null] - Additional Authenticated Data (e.g., athlete_id)
 * @returns {{ envelopeBuffer: Buffer, ciphertext: Buffer, iv: string, authTag: string }}
 */
export function encryptDocument(fileBuffer, aad = null) {
  const masterKey = getMasterKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, masterKey, iv);

  if (aad) {
    cipher.setAAD(Buffer.isBuffer(aad) ? aad : Buffer.from(aad, 'utf8'));
  }

  const ciphertext = Buffer.concat([cipher.update(fileBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Self-contained binary envelope
  const envelopeBuffer = Buffer.concat([
    ENVELOPE_MAGIC, // 4 bytes
    iv,             // 12 bytes
    authTag,        // 16 bytes
    ciphertext,     // remaining bytes
  ]);

  return {
    envelopeBuffer,
    ciphertext,
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
  };
}

/**
 * Decrypt a Document Buffer using AES-256-GCM
 *
 * Accepts either:
 * 1. A self-contained envelope Buffer starting with 'ALV1' magic header.
 * 2. Explicit ciphertext Buffer with iv and authTag (in hex or Buffer format).
 *
 * @param {Buffer} bufferOrCiphertext
 * @param {string|Buffer} [ivInput=null]
 * @param {string|Buffer} [authTagInput=null]
 * @param {string|Buffer} [aad=null]
 * @returns {Buffer} Decrypted plaintext buffer
 */
export function decryptDocument(bufferOrCiphertext, ivInput = null, authTagInput = null, aad = null) {
  const masterKey = getMasterKey();
  let iv;
  let authTag;
  let ciphertext;

  // Check if buffer is a self-contained ALV1 envelope
  if (
    bufferOrCiphertext.length >= 32 &&
    bufferOrCiphertext.subarray(0, 4).equals(ENVELOPE_MAGIC)
  ) {
    iv = bufferOrCiphertext.subarray(4, 16);
    authTag = bufferOrCiphertext.subarray(16, 32);
    ciphertext = bufferOrCiphertext.subarray(32);
  } else {
    if (!ivInput || !authTagInput) {
      throw new Error('Missing IV or Auth Tag for non-envelope encrypted document.');
    }
    iv = Buffer.isBuffer(ivInput) ? ivInput : Buffer.from(ivInput, 'hex');
    authTag = Buffer.isBuffer(authTagInput) ? authTagInput : Buffer.from(authTagInput, 'hex');
    ciphertext = bufferOrCiphertext;
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, masterKey, iv);
  decipher.setAuthTag(authTag);

  if (aad) {
    decipher.setAAD(Buffer.isBuffer(aad) ? aad : Buffer.from(aad, 'utf8'));
  }

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Encrypt Sensitive String Field (e.g., date of birth, personal passport notes)
 *
 * @param {string} plaintext
 * @returns {string} Encrypted format: 'v1:<iv_hex>:<tag_hex>:<ciphertext_hex>'
 */
export function encryptPII(plaintext) {
  if (!plaintext) return null;
  const masterKey = getMasterKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, masterKey, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `v1:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt Sensitive String Field
 *
 * @param {string} encryptedString - Format: 'v1:<iv_hex>:<tag_hex>:<ciphertext_hex>'
 * @returns {string} Plaintext string
 */
export function decryptPII(encryptedString) {
  if (!encryptedString) return null;
  const parts = encryptedString.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Invalid encrypted PII format');
  }

  const [, ivHex, tagHex, cipherHex] = parts;
  const masterKey = getMasterKey();
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(tagHex, 'hex');
  const ciphertext = Buffer.from(cipherHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, masterKey, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

/**
 * Cryptographic Audit Logger (Writes directly to system_audit_logs)
 *
 * @param {Object} entry
 * @param {string} entry.actorUserId - User UUID performing the action
 * @param {string} entry.actionType - Action identifier (e.g. 'KYC_DOCUMENT_DECRYPTED')
 * @param {string} entry.targetTable - Table being accessed (e.g. 'kyc_identity_documents')
 * @param {string} entry.targetId - UUID of target entity
 * @param {Object} [entry.beforeState=null]
 * @param {Object} [entry.afterState=null]
 */
export async function logAuditEvent({
  actorUserId,
  actionType,
  targetTable,
  targetId,
  beforeState = null,
  afterState = null,
}) {
  const sql = `
    INSERT INTO system_audit_logs (
      actor_user_id, action_type, target_table, target_id, before_state, after_state
    ) VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING log_id, created_at;
  `;

  try {
    const res = await query(sql, [
      actorUserId || null,
      actionType,
      targetTable,
      targetId,
      beforeState ? JSON.stringify(beforeState) : null,
      afterState ? JSON.stringify(afterState) : null,
    ]);
    return res.rows[0];
  } catch (err) {
    // Log error to console without breaking the critical user path
    console.error('⚠️ [Audit Log Error]: Failed to write audit log entry', {
      actionType,
      targetId,
      error: err.message,
    });
    return null;
  }
}
