import { NextRequest } from 'next/server';
import {
  withAuth,
  createSuccessResponse,
  createErrorResponse,
  getClientIp,
  getUserAgent,
} from '@/lib/middleware/auth';
import { VerificationRepository } from '@/lib/repositories/verification.repository';
import { AuditService } from '@/lib/services/audit.service';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { PrivyClient } from '@privy-io/server-auth';
import { AuthMethod, WalletType } from '@prisma/client';
import Stripe from 'stripe';
import prisma from '@/lib/prisma';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-09-30.clover',
});

/**
 * POST /api/verifications/create-session
 *
 * Create Stripe Identity verification session for Stripe-hosted flow.
 * User will be redirected to Stripe's verification page.
 *
 * Body:
 * - level: VerificationLevel (BASIC, ENHANCED, INSTITUTIONAL)
 *
 * Protected route - requires authentication
 */
export const POST = withAuth(async (request: NextRequest, { userId }) => {
  try {
    const body = await request.json();
    const { level } = body;

    // Validate level
    if (!level || !['BASIC', 'ENHANCED', 'INSTITUTIONAL'].includes(level)) {
      return createErrorResponse(
        'Invalid verification level. Must be BASIC, ENHANCED, or INSTITUTIONAL',
        400
      );
    }

    // IMPORTANT: userId from withAuth is the Privy user ID, not the database user ID
    // We need to resolve the database user ID first
    let user = await prisma.user.findUnique({
      where: { privyUserId: userId },
      select: { id: true, email: true, walletAddress: true },
    });

    // If user doesn't exist, auto-create from Privy data (similar to /api/auth/me)
    if (!user) {
      // Fetch user data from Privy
      const privyClient = new PrivyClient(
        process.env.NEXT_PUBLIC_PRIVY_APP_ID!,
        process.env.PRIVY_APP_SECRET!
      );

      const privyUser = await privyClient.getUser(userId);
      const linkedAccounts = privyUser.linkedAccounts || [];
      const primaryAccount = linkedAccounts[0];

      let authMethod: AuthMethod = 'EMAIL';
      let walletAddress: string | null = null;
      let walletType: WalletType | null = null;
      let email: string | null = null;
      let phone: string | null = null;

      // Extract auth method
      if (primaryAccount) {
        if (primaryAccount.type === 'wallet') {
          authMethod = 'WALLET';
        } else if (primaryAccount.type === 'email') {
          authMethod = 'EMAIL';
          email = primaryAccount.address;
        } else if (primaryAccount.type === 'phone') {
          authMethod = 'SMS';
          phone = primaryAccount.number;
        } else if (primaryAccount.type === 'google_oauth') {
          authMethod = 'GOOGLE';
          email = primaryAccount.email || null;
        } else if (primaryAccount.type === 'apple_oauth') {
          authMethod = 'APPLE';
          email = primaryAccount.email || null;
        } else if (primaryAccount.type === 'discord_oauth') {
          authMethod = 'DISCORD';
          email = primaryAccount.email || null;
        }
      }

      // Extract wallet info
      if (privyUser.wallet) {
        walletAddress = privyUser.wallet.address;
        walletType = privyUser.wallet.walletClientType === 'privy' ? 'EMBEDDED' : 'EXTERNAL';
      }

      // Determine if crypto-native
      const isCryptoNative = privyUser.wallet?.walletClientType !== 'privy';

      // Create user in database
      const createdUser = await prisma.user.create({
        data: {
          privyUserId: userId,
          walletAddress,
          authMethod,
          walletType,
          email: email || undefined,
          phone: phone || undefined,
          isCryptoNative,
          isVerified: false,
        },
      });

      console.log('[Verification] Auto-created user from Privy data:', createdUser.id);

      user = {
        id: createdUser.id,
        email: createdUser.email,
        walletAddress: createdUser.walletAddress,
      };
    }

    // Now we have the database user ID - use it for all subsequent operations
    const dbUserId = user.id;

    // Check for existing pending verifications
    const verificationRepository = new VerificationRepository(prisma);
    const existingVerifications = await verificationRepository.findByUserId(dbUserId);

    const hasActiveVerification = existingVerifications.some(
      v => ['PENDING', 'PROCESSING'].includes(v.status)
    );

    if (hasActiveVerification) {
      return createErrorResponse(
        'You already have an active verification in progress. Please wait for it to complete.',
        400
      );
    }

    // 1. Create verification record in our database
    const verification = await verificationRepository.create({
      user: { connect: { id: dbUserId } },
      verificationLevel: level,
      status: 'PENDING',
      provider: 'STRIPE',
      riskLevel: 'LOW',
      riskScore: 0,
    });

    // 2. Create Stripe verification session
    const returnUrl = `${process.env.NEXT_PUBLIC_APP_URL}/verification/${verification.id}/status?session_id={VERIFICATION_SESSION_ID}`;

    console.log('[Stripe Session] Creating verification session:', {
      verificationId: verification.id,
      userId: dbUserId,
      level,
      returnUrl,
    });

    const session = await stripe.identity.verificationSessions.create({
      type: 'document',

      // Store our IDs in metadata for webhook processing
      metadata: {
        verifyonce_user_id: dbUserId,
        verifyonce_verification_id: verification.id,
        verification_level: level,
        user_email: user.email || '',
        user_wallet: user.walletAddress || '',
      },

      // Configure document requirements based on tier
      options: {
        document: {
          // All tiers support these document types
          allowed_types: ['driving_license', 'passport', 'id_card'],

          // Enhanced and Institutional require live capture
          require_live_capture: level !== 'BASIC',

          // Enhanced and Institutional require selfie match
          require_matching_selfie: level !== 'BASIC',
        },
      },

      // Return URL after user completes verification
      return_url: returnUrl,
    });

    console.log('[Stripe Session] Session created successfully:', {
      sessionId: session.id,
      verificationUrl: session.url,
      returnUrl: session.return_url,
      status: session.status,
    });

    // 3. Store Stripe session ID in our database
    await verificationRepository.update(verification.id, {
      providerReference: session.id,
    });

    // 4. Log verification initiation
    const auditLogRepository = new AuditLogRepository(prisma);
    const auditService = new AuditService(auditLogRepository);

    await auditService.log({
      userId: dbUserId,
      action: 'VERIFICATION_STARTED',
      resourceType: 'verification',
      resourceId: verification.id,
      description: `Started ${level} verification with Stripe Identity`,
      metadata: {
        verificationLevel: level,
        stripeSessionId: session.id,
      },
      ipAddress: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    // 5. Return session details for frontend redirect
    return createSuccessResponse({
      verificationId: verification.id,
      sessionId: session.id,
      verificationUrl: session.url, // Stripe's hosted verification page
      message: 'Verification session created. Redirecting to Stripe...',
    });

  } catch (error) {
    console.error('Failed to create Stripe verification session:', error);

    const errorMessage = error instanceof Error
      ? error.message
      : 'Failed to create verification session';

    return createErrorResponse(errorMessage, 500);
  }
});

/**
 * GET /api/verifications/create-session
 *
 * Not supported - use POST to create session
 */
export async function GET() {
  return createErrorResponse('Method not allowed. Use POST to create verification session.', 405);
}
