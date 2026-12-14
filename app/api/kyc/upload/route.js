import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { encryptDocument, encryptPII, computeBlindIndex, maskPII, logAuditEvent } from '../../../../lib/vault.js';
import { uploadVaultBuffer } from '../../../../lib/s3.js';
import { analyzeIdentityDocument } from '../../../../lib/ocr.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

const ALLOWED_DOC_TYPES = [
  'passport',
  'national_id',
  'birth_certificate',
  'school_transcript',
  'guardian_consent',
];

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB limit

function detectFileType(buffer) {
  if (buffer.subarray(0, 5).toString() === '%PDF-') return 'application/pdf';
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

/**
 * POST /api/kyc/upload
 * AES-256-GCM Encrypted KYC Document Ingestion with HMAC-SHA256 Blind Indexing.
 */
export const POST = withAuth(
  async (request, { user }) => {
    try {
      const formData = await request.formData();
      const file = formData.get('file');
      const docType = formData.get('docType');
      const docNumber = formData.get('docNumber');
      const targetAthleteId = formData.get('athleteId') || user.athleteId;

      // 1. Validation
      if (!file || typeof file === 'string') {
        return NextResponse.json({ error: 'A valid document file is required' }, { status: 400 });
      }

      if (!docType || !ALLOWED_DOC_TYPES.includes(docType)) {
        return NextResponse.json(
          { error: `Invalid docType. Allowed: ${ALLOWED_DOC_TYPES.join(', ')}` },
          { status: 400 }
        );
      }

      if (typeof docNumber !== 'string' || docNumber.trim().length < 4 || docNumber.trim().length > 128) {
        return NextResponse.json(
          { error: 'Valid document number is required for deduplication & verification' },
          { status: 400 }
        );
      }

      if (!targetAthleteId) {
        return NextResponse.json(
          { error: 'Target athlete ID could not be determined. Please specify athleteId.' },
          { status: 400 }
        );
      }

      if (user.role === ROLES.ATHLETE) {
        const owned = await query('SELECT 1 FROM athlete_profiles WHERE athlete_id = $1 AND user_id = $2', [targetAthleteId, user.userId]);
        if (!owned.rows.length) return NextResponse.json({ error: 'You can only upload documents for your own profile.' }, { status: 403 });
      } else if (user.role === ROLES.ACADEMY_ADMIN) {
        const member = await query(
          `SELECT 1 FROM athlete_profiles a JOIN organization_members m ON m.org_id = a.primary_org_id
           WHERE a.athlete_id = $1 AND m.user_id = $2 AND m.left_at IS NULL AND m.org_role = 'director'`,
          [targetAthleteId, user.userId]
        );
        if (!member.rows.length) return NextResponse.json({ error: 'This athlete is not in your academy roster.' }, { status: 403 });
      }

      if (!file.size || file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: 'File size exceeds maximum allowed limit (15MB)' },
          { status: 413 }
        );
      }

      // 2. Compute Deterministic Blind Index for Document Number (No Plaintext Stored)
      const docNumberSha256 = computeBlindIndex(docNumber);

      // 3. Prevent Duplicate Registration Fraud (check UNIQUE doc_type + doc_number_sha256)
      const duplicateCheck = await query(
        `SELECT kyc_doc_id, athlete_id, status 
         FROM kyc_identity_documents 
         WHERE doc_type = $1 AND doc_number_sha256 = $2
           AND status IN ('pending', 'verified', 'flagged_review')
         LIMIT 1;`,
        [docType, docNumberSha256]
      );

      if (duplicateCheck.rows.length > 0) {
        return NextResponse.json(
          {
            error: 'Duplicate document detected: This identification document has already been registered.',
            code: 'DUPLICATE_KYC_DOCUMENT',
          },
          { status: 409 }
        );
      }

      // 4. Read File into Binary Buffer
      const arrayBuffer = await file.arrayBuffer();
      const fileBuffer = Buffer.from(arrayBuffer);
      const detectedMimeType = detectFileType(fileBuffer);
      if (!detectedMimeType) {
        return NextResponse.json({ error: 'Unsupported or invalid file. Upload a valid PDF, PNG, JPEG, or WebP document.' }, { status: 415 });
      }

      // 5. Encrypt with AES-256-GCM Envelope (using athleteId as Additional Authenticated Data)
      const encrypted = encryptDocument(fileBuffer, targetAthleteId);

      // 6. Store Encrypted Envelope in S3/R2 Vault
      const vaultKey = `kyc-vault/${targetAthleteId}/${docType}-${crypto.randomUUID()}.enc`;
      await uploadVaultBuffer({
        key: vaultKey,
        buffer: encrypted.envelopeBuffer,
        contentType: 'application/octet-stream',
        metadata: {
          'x-athlolink-doc-type': docType,
          'x-athlolink-athlete-id': targetAthleteId,
        },
      });

      // OCR runs locally in the application container. Extracted identity fields are encrypted separately.
      const ocrResult = await analyzeIdentityDocument(fileBuffer, detectedMimeType, docNumber.trim());
      const ocrMetadata = {
        doc_type: docType,
        masked_number: maskPII(docNumber),
        file_name: file.name.replace(/[\\/\r\n\"<>]/g, '_').slice(0, 180),
        file_size_bytes: file.size,
        mime_type: detectedMimeType,
        uploaded_by_role: user.role,
        encrypted_at: new Date().toISOString(),
        analysis_status: ocrResult.status,
        analysis_provider: ocrResult.provider,
        analysis_note: ocrResult.reason || null,
        extracted_field_count: ocrResult.fieldCount || 0,
        document_number_match: ocrResult.documentNumberMatches,
        mrz_checksum_valid: ocrResult.mrzChecksumValid,
        masked_extracted_number: ocrResult.fields?.document_number ? maskPII(ocrResult.fields.document_number) : null,
      };
      const encryptedOcrFields = Object.keys(ocrResult.fields || {}).length
        ? encryptPII(JSON.stringify(ocrResult.fields))
        : null;

      // 8. Insert into kyc_identity_documents
      const insertSql = `
        INSERT INTO kyc_identity_documents (
          athlete_id, doc_type, encrypted_file_uri, doc_number_sha256,
          mrz_checksum_valid, exif_tamper_score, ocr_extracted_json,
          ocr_match_confidence, ocr_result_encrypted, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')
        RETURNING kyc_doc_id, athlete_id, doc_type, status, created_at;
      `;

      const insertRes = await query(insertSql, [
        targetAthleteId,
        docType,
        vaultKey,
        docNumberSha256,
        ocrResult.mrzChecksumValid,
        null,
        JSON.stringify(ocrMetadata),
        null,
        encryptedOcrFields,
      ]);

      const newDoc = insertRes.rows[0];

      // 9. Write Immutable Cryptographic Audit Log
      await logAuditEvent({
        actorUserId: user.userId,
        actionType: 'KYC_DOCUMENT_UPLOADED',
        targetTable: 'kyc_identity_documents',
        targetId: newDoc.kyc_doc_id,
        afterState: {
          doc_type: docType,
          status: 'pending',
          vault_key: vaultKey,
        },
      });

      return NextResponse.json(
        {
          success: true,
          message: `Document encrypted and vaulted. OCR status: ${ocrResult.status}. Manual review is still required.`,
          document: {
            kycDocId: newDoc.kyc_doc_id,
            athleteId: newDoc.athlete_id,
            docType: newDoc.doc_type,
            status: newDoc.status,
            maskedDocNumber: maskPII(docNumber),
            ocrStatus: ocrResult.status,
            createdAt: newDoc.created_at,
          },
        },
        { status: 201 }
      );
    } catch (err) {
      console.error('❌ [KYC Upload Error]:', err);
      if (err.code === '23505') {
        return NextResponse.json({ error: 'This document already has an active or verified submission. You can upload it again after a rejection.' }, { status: 409 });
      }
      return NextResponse.json(
          { error: 'Failed to process encrypted KYC upload' },
        { status: 500 }
      );
    }
  },
  { roles: [ROLES.ATHLETE, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] }
);
