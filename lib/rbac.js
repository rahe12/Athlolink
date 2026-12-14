import { verifyToken } from './auth.js';

/**
 * Standard AthloLink User Roles (matches Postgres enum user_role)
 */
export const ROLES = {
  ATHLETE: 'athlete',
  COACH: 'coach',
  ACADEMY_ADMIN: 'academy_admin',
  SCOUT: 'scout',
  PLATFORM_ADMIN: 'platform_admin',
};

/**
 * Granular System Permissions
 */
export const PERMISSIONS = {
  // KYC & PII Vault
  KYC_UPLOAD: 'kyc:upload',
  KYC_READ_OWN: 'kyc:read_own',
  KYC_LIST_ALL: 'kyc:list_all',
  KYC_DECRYPT: 'kyc:decrypt',
  KYC_VERIFY: 'kyc:verify',
  KYC_PURGE: 'kyc:purge',

  // System & Security Auditing
  AUDIT_LOG_VIEW: 'audit:view',
  AUDIT_LOG_WRITE: 'audit:write',

  // Athlete Profiles & Passports
  ATHLETE_READ_PUBLIC: 'athlete:read_public',
  ATHLETE_READ_VERIFIED: 'athlete:read_verified',
  ATHLETE_EDIT_OWN: 'athlete:edit_own',
  ATHLETE_TRUST_OVERRIDE: 'athlete:trust_override',

  // Scout & Recruitment
  SCOUT_ACCESS_PIPELINE: 'scout:access_pipeline',
  SCOUT_EXPORT_DOSSIER: 'scout:export_dossier',

  // Coach & Academy Management
  COACH_MANAGE_ROSTER: 'coach:manage_roster',
  ACADEMY_MANAGE_ATHLETES: 'academy:manage_athletes',
};

/**
 * Role-to-Permissions Mapping Table
 */
export const ROLE_PERMISSIONS = {
  [ROLES.PLATFORM_ADMIN]: Object.values(PERMISSIONS), // Superuser inherits all permissions

  [ROLES.ACADEMY_ADMIN]: [
    PERMISSIONS.KYC_UPLOAD,
    PERMISSIONS.KYC_READ_OWN,
    PERMISSIONS.ATHLETE_READ_PUBLIC,
    PERMISSIONS.ATHLETE_READ_VERIFIED,
    PERMISSIONS.ACADEMY_MANAGE_ATHLETES,
    PERMISSIONS.COACH_MANAGE_ROSTER,
  ],

  [ROLES.COACH]: [
    PERMISSIONS.ATHLETE_READ_PUBLIC,
    PERMISSIONS.ATHLETE_READ_VERIFIED,
    PERMISSIONS.COACH_MANAGE_ROSTER,
  ],

  [ROLES.SCOUT]: [
    PERMISSIONS.ATHLETE_READ_PUBLIC,
    PERMISSIONS.ATHLETE_READ_VERIFIED,
    PERMISSIONS.SCOUT_ACCESS_PIPELINE,
    PERMISSIONS.SCOUT_EXPORT_DOSSIER,
  ],

  [ROLES.ATHLETE]: [
    PERMISSIONS.KYC_UPLOAD,
    PERMISSIONS.KYC_READ_OWN,
    PERMISSIONS.ATHLETE_READ_PUBLIC,
    PERMISSIONS.ATHLETE_EDIT_OWN,
  ],
};

/**
 * Check if a user or role matches one of the allowed roles.
 * Supports both single role string and multi-role user object.
 */
export function hasRole(userOrRole, allowedRoles) {
  if (!userOrRole) return false;
  if (!Array.isArray(allowedRoles)) {
    allowedRoles = [allowedRoles];
  }
  if (allowedRoles.length === 0) return true;

  let userRoles = [];
  if (typeof userOrRole === 'object') {
    if (userOrRole.roles && Array.isArray(userOrRole.roles)) {
      userRoles = [...userOrRole.roles];
    }
    if (userOrRole.role && !userRoles.includes(userOrRole.role)) {
      userRoles.push(userOrRole.role);
    }
  } else {
    userRoles = [userOrRole];
  }

  if (userRoles.includes(ROLES.PLATFORM_ADMIN)) return true; // Superuser bypass
  return userRoles.some((r) => allowedRoles.includes(r));
}

/**
 * Check if a user or role possesses a specific permission.
 * Supports multi-role users by checking permissions across all assigned roles.
 */
export function hasPermission(userOrRole, permission) {
  if (!userOrRole) return false;

  let userRoles = [];
  if (typeof userOrRole === 'object') {
    if (userOrRole.roles && Array.isArray(userOrRole.roles)) {
      userRoles = [...userOrRole.roles];
    }
    if (userOrRole.role && !userRoles.includes(userOrRole.role)) {
      userRoles.push(userOrRole.role);
    }
  } else {
    userRoles = [userOrRole];
  }

  if (userRoles.includes(ROLES.PLATFORM_ADMIN)) return true;
  return userRoles.some((r) => (ROLE_PERMISSIONS[r] || []).includes(permission));
}

/**
 * Extract JWT token from incoming Next.js Request (Authorization header or Cookie)
 */
export function extractToken(request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.substring(7).trim();
  }
  if (request.cookies && typeof request.cookies.get === 'function') {
    const cookie = request.cookies.get('athlolink_token');
    return cookie ? cookie.value : null;
  }
  return null;
}

/**
 * Verify and retrieve authenticated user session from Request
 */
export function getAuthSession(request) {
  const token = extractToken(request);
  if (!token) return null;
  return verifyToken(token);
}

/**
 * JSON response helper compatible with Next.js and Standard Web API
 */
function jsonResponse(data, status = 200) {
  return Response.json(data, { status });
}

/**
 * Higher-Order Route Guard for Next.js App Router (Route Handlers)
 *
 * @param {Function} handler - (request, context) => Promise<Response>
 * @param {Object} options
 * @param {string[]} [options.roles] - Allowed roles (e.g. ['platform_admin', 'scout'])
 * @param {string[]} [options.permissions] - Required permissions
 * @param {Function} [options.checkOwnership] - Custom ABAC validator: async (user, context, request) => boolean
 */
export function withAuth(handler, options = {}) {
  const opts = Array.isArray(options) ? { roles: options } : (options || {});
  const { roles = [], permissions = [], checkOwnership = null } = opts;

  return async (request, context = {}) => {
    try {
      const user = getAuthSession(request);

      if (!user || !user.userId) {
        return jsonResponse(
          {
            error: 'Authentication required',
            code: 'AUTH_REQUIRED',
            message: 'A valid Bearer token or athlolink_token cookie is required.',
          },
          401
        );
      }

      // 1. Role validation
      if (roles.length > 0 && !hasRole(user, roles)) {
        return jsonResponse(
          {
            error: 'Access denied: insufficient role privileges',
            code: 'FORBIDDEN_ROLE',
            requiredRoles: roles,
            currentRoles: user.roles || [user.role],
          },
          403
        );
      }

      // 2. Permission validation
      if (permissions.length > 0) {
        const hasAllPerms = permissions.every((p) => hasPermission(user, p));
        if (!hasAllPerms) {
          return jsonResponse(
            {
              error: 'Access denied: missing required permissions',
              code: 'FORBIDDEN_PERMISSION',
              requiredPermissions: permissions,
            },
            403
          );
        }
      }

      // 3. ABAC Ownership validation (e.g. athlete modifying only their own profile)
      if (checkOwnership && typeof checkOwnership === 'function') {
        const isAuthorized = await checkOwnership(user, context, request);
        if (!isAuthorized && user.role !== ROLES.PLATFORM_ADMIN) {
          return jsonResponse(
            {
              error: 'Access denied: you do not have ownership of this resource',
              code: 'FORBIDDEN_OWNERSHIP',
            },
            403
          );
        }
      }

      // Execute handler with authenticated user attached in context
      return await handler(request, { ...context, user });
    } catch (err) {
      console.error('🔒 [RBAC withAuth Error]:', err);
      return jsonResponse(
        {
          error: 'Internal authorization error',
          details: process.env.NODE_ENV === 'development' ? err.message : undefined,
        },
        500
      );
    }
  };
}
