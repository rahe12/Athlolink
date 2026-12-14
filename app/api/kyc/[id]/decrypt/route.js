import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../../../lib/rbac.js';
import { decryptDocument, logAuditEvent } from '../../../../../lib/vault.js';
import { downloadVaultBuffer } from '../../../../../lib/s3.js';
import { query } from '../../../../../lib/db.js';

export const dynamic = 'force-dynamic';

/**
 * GET /api/kyc/[id]/decrypt
 *
 * RESTRICTED COMPLIANCE ENDPOINT
 * Decrypts an AES-256-GCM vaulted document JIT (Just-In-Time) for KYC verification.
 * Emits an immutable audit log entry for every decryption request.
 */
export const GET = withAuth(
  async (request, { params, user }) => {
    const { id } = params;

    try {
      // 1. Fetch KYC document metadata
      const docRes = await query(
        `SELECT kyc_doc_id, athlete_id, doc_type, encrypted_file_uri, status, ocr_extracted_json
         FROM kyc_identity_documents
         WHERE kyc_doc_id = $1
         LIMIT 1;`,
        [id]
      );

      if (docRes.rows.length === 0) {
        return NextResponse.json({ error: 'KYC document not found' }, { status: 404 });
      }

      const doc = docRes.rows[0];

      // 2. Strict Access Control: If caller is athlete, they can only decrypt their own doc
      if (user.role === ROLES.ATHLETE) {
        const owned = await query('SELECT 1 FROM athlete_profiles WHERE athlete_id = $1 AND user_id = $2', [doc.athlete_id, user.userId]);
        if (!owned.rows.length) {
        return NextResponse.json(
          { error: 'Access denied: unauthorized KYC document access' },
          { status: 403 }
        );
        }
      }

      // 3. Download encrypted envelope from S3/R2 Vault
      const encryptedBuffer = await downloadVaultBuffer({ key: doc.encrypted_file_uri });

      // 4. Decrypt in memory using AES-256-GCM with athlete_id as Authenticated Data
      const decryptedBuffer = decryptDocument(
        encryptedBuffer,
        null,
        null,
        doc.athlete_id
      );

      // 5. Emit Immutable Cryptographic Audit Log
      await logAuditEvent({
        actorUserId: user.userId,
        actionType: 'KYC_DOCUMENT_DECRYPTED',
        targetTable: 'kyc_identity_documents',
        targetId: doc.kyc_doc_id,
        beforeState: { status: doc.status, doc_type: doc.doc_type },
        afterState: { decrypted_by_user: user.userId, decrypted_by_role: user.role },
      });

      // 6. Return decrypted stream with secure headers
      const allowedMimeTypes = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
      const candidateMimeType = doc.ocr_extracted_json?.mime_type;
      const mimeType = allowedMimeTypes.has(candidateMimeType) ? candidateMimeType : 'application/octet-stream';
      const rawName = doc.ocr_extracted_json?.file_name || `document-${doc.doc_type}`;
      const fileName = String(rawName).replace(/[\\/\r\n\"<>]/g, '_').slice(0, 180) || 'identity-document';

      return new Response(decryptedBuffer, {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Disposition': `inline; filename="${fileName}"`,
          'Content-Security-Policy': "default-src 'none'; sandbox",
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch (err) {
      console.error('❌ [KYC Decryption Error]:', err);
      return NextResponse.json(
        { error: 'Decryption failed: cryptographic integrity failure or missing key', details: err.message },
        { status: 500 }
      );
    }
  },
  { roles: [ROLES.PLATFORM_ADMIN, ROLES.ATHLETE] }
);
