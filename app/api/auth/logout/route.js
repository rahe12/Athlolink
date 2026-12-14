import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/logout
 * Clears the auth session cookie.
 */
export async function POST() {
  const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
  
  // Explicitly invalidate cookie with matching path
  response.cookies.set({
    name: 'athlolink_token',
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}
