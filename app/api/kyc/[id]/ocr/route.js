import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../../../lib/rbac.js';
import { query } from '../../../../../lib/db.js';
import { decryptPII, logAuditEvent } from '../../../../../lib/vault.js';

export const dynamic = 'force-dynamic';

export const GET = withAuth(async (request, { user, params }) => {
  const result = await query(
    `SELECT k.kyc_doc_id, k.athlete_id, k.ocr_result_encrypted, k.ocr_extracted_json
     FROM kyc_identity_documents k WHERE k.kyc_doc_id = $1 LIMIT 1`, [params.id]
  );
  const doc = result.rows[0];
  if (!doc) return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  const isAdmin = user.role === ROLES.PLATFORM_ADMIN || user.roles?.includes(ROLES.PLATFORM_ADMIN);
  const isOwner = user.role === ROLES.ATHLETE && await query(
    'SELECT 1 FROM athlete_profiles WHERE athlete_id = $1 AND user_id = $2 LIMIT 1', [doc.athlete_id, user.userId]
  ).then((res) => Boolean(res.rows[0]));
  if (!isAdmin && !isOwner) return NextResponse.json({ error: 'You cannot access these OCR results.' }, { status: 403 });

  let fields = null;
  try { fields = doc.ocr_result_encrypted ? JSON.parse(decryptPII(doc.ocr_result_encrypted)) : null; }
  catch { return NextResponse.json({ error: 'Encrypted OCR results could not be read.' }, { status: 500 }); }

  await logAuditEvent({
    actorUserId: user.userId,
    actionType: 'KYC_OCR_RESULT_ACCESSED',
    targetTable: 'kyc_identity_documents',
    targetId: doc.kyc_doc_id,
    afterState: { accessed_by_role: user.role, field_count: Object.keys(fields || {}).length },
  });
  return NextResponse.json({ fields, analysis: doc.ocr_extracted_json });
}, { roles: [ROLES.ATHLETE, ROLES.PLATFORM_ADMIN] });
