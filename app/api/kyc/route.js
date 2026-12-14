import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../lib/rbac.js';
import { query } from '../../../lib/db.js';

export const dynamic = 'force-dynamic';

/**
 * GET /api/kyc
 * Query KYC document inventory with strict RBAC boundary checks.
 */
export const GET = withAuth(
  async (request, { user }) => {
    try {
      const url = new URL(request.url);
      const statusFilter = url.searchParams.get('status');
      const athleteFilter = url.searchParams.get('athleteId');

      let sql = `
        SELECT 
          k.kyc_doc_id, k.athlete_id, k.doc_type, k.status,
          k.ocr_match_confidence, k.ocr_extracted_json,
          k.reviewed_at, k.review_notes, k.created_at,
          reviewer.full_name AS reviewer_name,
          u.full_name AS athlete_name, u.email AS athlete_email,
          a.public_slug, a.current_trust_tier
        FROM kyc_identity_documents k
        JOIN athlete_profiles a ON k.athlete_id = a.athlete_id
        JOIN users u ON a.user_id = u.user_id
        LEFT JOIN users reviewer ON reviewer.user_id = k.reviewed_by
      `;

      const params = [];
      const conditions = [];

      // RBAC scoping
      if (user.role === ROLES.ATHLETE) {
        // Athletes can only query their own documents
        params.push(user.athleteId);
        conditions.push(`k.athlete_id = $${params.length}`);
      } else if (user.role === ROLES.ACADEMY_ADMIN) {
        // Academy admin can query athletes in their organization
        params.push(user.userId);
        conditions.push(`
          a.primary_org_id IN (
            SELECT org_id FROM organization_members WHERE user_id = $${params.length} AND left_at IS NULL
          )
        `);
      } else if (user.role === ROLES.PLATFORM_ADMIN) {
        // Platform admin can filter freely
        if (athleteFilter) {
          params.push(athleteFilter);
          conditions.push(`k.athlete_id = $${params.length}`);
        }
      }

      if (statusFilter) {
        params.push(statusFilter);
        conditions.push(`k.status = $${params.length}`);
      }

      if (conditions.length > 0) {
        sql += ` WHERE ` + conditions.join(' AND ');
      }

      sql += ` ORDER BY k.created_at DESC LIMIT 100;`;

      const res = await query(sql, params);

      // Sanitize output (ensure no sensitive raw paths or internal hashes leak)
      const documents = res.rows.map((row) => ({
        kycDocId: row.kyc_doc_id,
        athleteId: row.athlete_id,
        athleteName: row.athlete_name,
        athleteEmail: row.athlete_email,
        publicSlug: row.public_slug,
        currentTrustTier: row.current_trust_tier,
        docType: row.doc_type,
        status: row.status,
        analysisStatus: row.ocr_extracted_json?.analysis_status || 'not_configured',
        extractedFieldCount: row.ocr_extracted_json?.extracted_field_count || 0,
        maskedNumber: row.ocr_extracted_json?.masked_number || '••••••••',
        fileName: user.role === ROLES.PLATFORM_ADMIN || user.role === ROLES.ATHLETE ? row.ocr_extracted_json?.file_name : null,
        reviewedAt: row.reviewed_at,
        reviewNotes: row.review_notes,
        reviewerName: row.reviewer_name,
        createdAt: row.created_at,
      }));

      return NextResponse.json({
        total: documents.length,
        documents,
      });
    } catch (err) {
      console.error('❌ [KYC List Error]:', err);
      return NextResponse.json(
        { error: 'Failed to list KYC documents', details: err.message },
        { status: 500 }
      );
    }
  },
  { roles: [ROLES.ATHLETE, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] }
);
