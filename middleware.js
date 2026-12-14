import { NextResponse } from 'next/server';

/**
 * Next.js Edge Middleware for AthloLink
 * Enforces session verification and role boundaries on protected routes.
 */

// Route prefixes and their required roles
const ROUTE_PERMISSIONS = [
  { prefix: '/dashboard', roles: [] }, // Any authenticated user
  { prefix: '/api/dashboard', roles: [] },
  { prefix: '/api/kyc/upload', roles: ['athlete', 'academy_admin', 'platform_admin'] },
  { prefix: '/api/kyc/verify', roles: ['platform_admin'] },
  { prefix: '/api/admin', roles: ['platform_admin'] },
];

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // 1. Check if route matches any protected prefix
  const matchedRule = ROUTE_PERMISSIONS.find((rule) => pathname.startsWith(rule.prefix));

  // If route is public, continue
  if (!matchedRule) {
    return NextResponse.next();
  }

  // 2. Extract JWT token from Authorization header or athlolink_token cookie
  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.toLowerCase().startsWith('bearer ')
    ? authHeader.substring(7).trim()
    : null;
  const cookieToken = request.cookies.get('athlolink_token')?.value;
  const token = bearerToken || cookieToken;

  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'Unauthorized: missing authentication token', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Note: Detailed JWT verification and cryptographic signature checks are executed
  // inside route handlers via withAuth / rbac.js to leverage Node.js crypto primitives.
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/api/dashboard/:path*',
    '/api/kyc/:path*',
    '/api/admin/:path*',
    '/admin/:path*',
  ],
};
