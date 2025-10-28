import { NextRequest, NextResponse } from 'next/server';
import { PrivyClient } from '@privy-io/server-auth';

/**
 * Privy Authentication Middleware
 *
 * Verifies Privy auth tokens on protected API routes.
 * Uses @privy-io/server-auth for server-side verification.
 */

// Initialize Privy client
const privyClient = new PrivyClient(
  process.env.NEXT_PUBLIC_PRIVY_APP_ID!,
  process.env.PRIVY_APP_SECRET!
);

/**
 * Extract auth token from request
 */
function extractAuthToken(request: NextRequest): string | null {
  // Check Authorization header
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  // Check cookie (Privy sets this automatically)
  const privyToken = request.cookies.get('privy-token')?.value;
  if (privyToken) {
    return privyToken;
  }

  return null;
}

/**
 * Verify Privy authentication token
 */
export async function verifyPrivyAuth(
  request: NextRequest
): Promise<{
  authenticated: boolean;
  userId?: string;
  error?: string;
}> {
  try {
    const token = extractAuthToken(request);

    if (!token) {
      return {
        authenticated: false,
        error: 'No authentication token found',
      };
    }

    // Verify token with Privy
    const verifiedClaims = await privyClient.verifyAuthToken(token);

    return {
      authenticated: true,
      userId: verifiedClaims.userId,
    };
  } catch (error) {
    console.error('Auth verification error:', error);
    return {
      authenticated: false,
      error: 'Invalid or expired authentication token',
    };
  }
}

/**
 * Middleware wrapper for protected API routes
 * Usage: export const GET = withAuth(async (req, context) => { ... })
 */
export function withAuth<T extends any[]>(
  handler: (
    request: NextRequest,
    context: { params: any; userId: string },
    ...args: T
  ) => Promise<NextResponse>
) {
  return async (
    request: NextRequest,
    context: { params: any },
    ...args: T
  ): Promise<NextResponse> => {
    const authResult = await verifyPrivyAuth(request);

    if (!authResult.authenticated || !authResult.userId) {
      return NextResponse.json(
        {
          error: authResult.error || 'Unauthorized',
          authenticated: false,
        },
        { status: 401 }
      );
    }

    // Resolve params if it's a Promise (Next.js 15)
    const resolvedParams = context.params instanceof Promise 
      ? await context.params 
      : context.params;

    // Add userId to context
    const authContext = {
      ...context,
      params: resolvedParams,
      userId: authResult.userId,
    };

    return handler(request, authContext, ...args);
  };
}

/**
 * Middleware for optional authentication
 * Allows both authenticated and unauthenticated requests
 */
export function withOptionalAuth<T extends any[]>(
  handler: (
    request: NextRequest,
    context: { params: any; userId?: string; authenticated: boolean },
    ...args: T
  ) => Promise<NextResponse>
) {
  return async (
    request: NextRequest,
    context: { params: any },
    ...args: T
  ): Promise<NextResponse> => {
    const authResult = await verifyPrivyAuth(request);

    // Resolve params if it's a Promise (Next.js 15)
    const resolvedParams = context.params instanceof Promise 
      ? await context.params 
      : context.params;

    const authContext = {
      ...context,
      params: resolvedParams,
      userId: authResult.userId,
      authenticated: authResult.authenticated,
    };

    return handler(request, authContext, ...args);
  };
}

/**
 * Extract user IP address from request
 */
export function getClientIp(request: NextRequest): string | undefined {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    request.headers.get('x-real-ip') ||
    undefined
  );
}

/**
 * Extract user agent from request
 */
export function getUserAgent(request: NextRequest): string | undefined {
  return request.headers.get('user-agent') || undefined;
}

/**
 * Create standardized error response
 */
export function createErrorResponse(
  error: string,
  status: number = 400
): NextResponse {
  return NextResponse.json(
    {
      error,
      success: false,
    },
    { status }
  );
}

/**
 * Create standardized success response
 */
export function createSuccessResponse<T>(
  data: T,
  status: number = 200
): NextResponse {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status }
  );
}
