import { NextRequest } from 'next/server';
import {
  withAuth,
  createSuccessResponse,
  createErrorResponse,
  getClientIp,
  getUserAgent,
} from '@/lib/middleware/auth';
import { VerificationRepository } from '@/lib/repositories/verification.repository';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { DocumentRepository } from '@/lib/repositories/document.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { UserRepository } from '@/lib/repositories/user.repository';
import { PersonalDataRepository } from '@/lib/repositories/personal-data.repository';
import { KYCService } from '@/lib/services/kyc/kyc.service';
import { AuditService } from '@/lib/services/audit.service';
import { AttestationService } from '@/lib/services/attestation.service';
import { UserService } from '@/lib/services/user.service';
import Stripe from 'stripe';
import prisma from '@/lib/prisma';
import { VerificationResult } from '@/lib/types/kyc.types';
import { VerificationLevel, VerificationStatus } from '@prisma/client';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-09-30.clover',
});

/**
 * POST /api/verifications/[id]/complete-session
 *
 * Process Stripe verification session results from return URL.
 * This provides immediate feedback when user returns from Stripe,
 * without waiting for webhook delivery.
 *
 * Body:
 * - sessionId: string - Stripe verification session ID from return URL
 *
 * Protected route - requires authentication
 */
export const POST = withAuth(
  async (request: NextRequest, { params, userId }: { params: { id: string }; userId: string }) => {
    try {
      console.log('[Complete Session] === COMPLETING VERIFICATION SESSION ===');

      const verificationId = params.id;
      const body = await request.json();
      const { sessionId } = body;

      console.log('[Complete Session] Verification ID:', verificationId);
      console.log('[Complete Session] Session ID:', sessionId);
      console.log('[Complete Session] Privy User ID:', userId);

      if (!sessionId) {
        console.error('[Complete Session] ❌ Missing session ID');
        return createErrorResponse('Session ID is required', 400);
      }

      // Initialize repositories
      const verificationRepository = new VerificationRepository(prisma);
      const attestationRepository = new AttestationRepository(prisma);
      const documentRepository = new DocumentRepository(prisma);
      const auditLogRepository = new AuditLogRepository(prisma);
      const auditService = new AuditService(auditLogRepository);

      // Fetch verification
      const verification = await verificationRepository.findById(verificationId);

      if (!verification) {
        return createErrorResponse('Verification not found', 404);
      }

      // Resolve database user ID from Privy user ID
      const user = await prisma.user.findUnique({
        where: { privyUserId: userId },
        select: { id: true },
      });

      if (!user) {
        return createErrorResponse('User not found', 404);
      }

      // Authorization check
      if (verification.userId !== user.id) {
        return createErrorResponse('Unauthorized: This verification does not belong to you', 403);
      }

      // Check if already processed
      if (['APPROVED', 'REJECTED', 'EXPIRED'].includes(verification.status)) {
        console.log('Verification already processed, returning cached status');
        return createSuccessResponse({
          verification: {
            id: verification.id,
            level: verification.verificationLevel,
            status: verification.status,
            completedAt: verification.completedAt,
          },
          message: 'Verification already completed',
          alreadyProcessed: true,
        });
      }

      // Fetch session from Stripe
      console.log('[Complete Session] Fetching Stripe verification session:', sessionId);
      const session = await stripe.identity.verificationSessions.retrieve(sessionId);
      console.log('[Complete Session] ✓ Retrieved session from Stripe');

      // Verify session belongs to this verification
      if (session.metadata?.verifyonce_verification_id !== verificationId) {
        console.error('[Complete Session] ❌ Session verification ID mismatch');
        console.error('[Complete Session] Expected:', verificationId);
        console.error('[Complete Session] Got:', session.metadata?.verifyonce_verification_id);
        return createErrorResponse('Session does not match verification', 400);
      }

      console.log('[Complete Session] Stripe session status:', session.status);
      console.log('[Complete Session] Session metadata:', session.metadata);

      // Process session based on status
      let verificationResult: VerificationResult | null = null;

      if (session.status === 'verified') {
        console.log('[Complete Session] ✅ Session verified, retrieving report...');

        // Retrieve the verification report
        const report = session.last_verification_report
          ? await stripe.identity.verificationReports.retrieve(
              session.last_verification_report as string
            )
          : null;

        if (!report) {
          console.error('[Complete Session] ❌ No verification report available');
          return createErrorResponse('No verification report available', 400);
        }

        console.log('[Complete Session] ✓ Retrieved verification report');

        // Check if all required checks passed
        const documentVerified = report.document?.status === 'verified';
        const selfieVerified = session.options?.document?.require_matching_selfie
          ? report.selfie?.status === 'verified'
          : true;

        const allChecksPassed = documentVerified && selfieVerified;

        console.log('[Complete Session] Document verified:', documentVerified);
        console.log('[Complete Session] Selfie verified:', selfieVerified);
        console.log('[Complete Session] All checks passed:', allChecksPassed);

        verificationResult = {
          success: allChecksPassed,
          providerVerificationId: session.id,
          status: allChecksPassed ? 'APPROVED' : 'REJECTED',
          verificationLevel: (session.metadata?.verification_level as VerificationLevel) || 'BASIC',
          results: {
            identityVerified: documentVerified,
            documentAuthentic: documentVerified,
            biometricMatch: selfieVerified,
            amlClear: undefined, // Stripe doesn't provide AML
            addressVerified: undefined,
            riskScore: undefined,
            jurisdiction: undefined,
          },
          metadata: {
            provider: 'stripe',
            providerCost: 1.50,
            processingTime: 0,
            completedAt: new Date(),
          },
        };
      } else if (session.status === 'requires_input') {
        console.log('[Complete Session] ⏳ Session requires input - verification not completed yet');
        // User hasn't completed verification yet
        return createSuccessResponse({
          verification: {
            id: verification.id,
            level: verification.verificationLevel,
            status: 'PENDING',
          },
          message: 'Verification not yet completed. Please complete the verification process.',
          needsInput: true,
        });
      } else if (session.status === 'canceled') {
        console.log('[Complete Session] ❌ Session was canceled');
        verificationResult = {
          success: false,
          providerVerificationId: session.id,
          status: 'REJECTED',
          verificationLevel: (session.metadata?.verification_level as VerificationLevel) || 'BASIC',
          results: {
            identityVerified: false,
            documentAuthentic: false,
          },
          metadata: {
            provider: 'stripe',
            providerCost: 1.50,
            processingTime: 0,
            completedAt: new Date(),
          },
        };
      }

      // Update verification in database if we have results
      if (verificationResult) {
        await verificationRepository.update(verificationId, {
          status: verificationResult.status,
          providerReference: verificationResult.providerVerificationId,
          amlScreeningPassed: verificationResult.results.amlClear || false,
          riskScore: verificationResult.results.riskScore || 0,
          riskLevel: verificationResult.results.riskScore && verificationResult.results.riskScore > 50 ? 'HIGH' : 'LOW',
          completedAt: verificationResult.status !== 'PENDING' ? new Date() : undefined,
        });

        // If approved, create attestation
        if (verificationResult.success && verificationResult.status === 'APPROVED') {
          console.log('✅ Verification approved, creating attestation...');

          try {
            const attestationService = new AttestationService();
            const attestationResult = await attestationService.createAttestationForVerification(
              verificationId
            );

            console.log('✅ Attestation created:', attestationResult.attestation.attestationId);

            // Log successful attestation creation
            await auditService.log({
              userId: user.id,
              action: 'ATTESTATION_CREATED',
              resourceType: 'attestation',
              resourceId: attestationResult.attestation.id,
              description: 'Attestation created successfully after verification',
              success: true,
              metadata: {
                verificationId,
                attestationId: attestationResult.attestation.attestationId,
                transactionSignature: attestationResult.attestation.transactionSignature,
              },
              ipAddress: getClientIp(request),
              userAgent: getUserAgent(request),
            });

            // Mark user as verified
            console.log('[Complete Session] Marking user as verified...');
            const userRepository = new UserRepository(prisma);
            const personalDataRepository = new PersonalDataRepository(prisma);
            const userService = new UserService(
              userRepository,
              personalDataRepository,
              auditService
            );
            await userService.markAsVerified(user.id);
            console.log('[Complete Session] ✅ User marked as verified');
          } catch (error) {
            console.error('❌ Failed to create attestation:', error);

            // Log attestation creation failure
            await auditService.log({
              userId: user.id,
              action: 'ATTESTATION_CREATED',
              resourceType: 'attestation',
              description: 'Attestation creation failed but verification approved',
              success: false,
              errorMessage: error instanceof Error ? error.message : 'Unknown error',
              metadata: {
                verificationId,
                verificationLevel: verificationResult.verificationLevel,
              },
              ipAddress: getClientIp(request),
              userAgent: getUserAgent(request),
            });

            // Don't fail the request - attestation can be retried later
            console.log('⚠️  Verification approved but attestation creation failed. Can retry later.');
          }
        }

        // Log completion
        const auditAction = verificationResult.status === 'APPROVED'
          ? 'VERIFICATION_APPROVED'
          : 'VERIFICATION_REJECTED';

        await auditService.log({
          userId: user.id,
          action: auditAction,
          resourceType: 'verification',
          resourceId: verificationId,
          description: `Verification ${verificationResult.status.toLowerCase()} via Stripe session`,
          success: verificationResult.success,
          metadata: {
            verificationLevel: verificationResult.verificationLevel,
            stripeSessionId: sessionId,
            status: verificationResult.status,
          },
          ipAddress: getClientIp(request),
          userAgent: getUserAgent(request),
        });

        // Return updated status
        console.log('[Complete Session] ✅ Successfully processed verification');
        console.log('[Complete Session] Final status:', verificationResult.status);

        return createSuccessResponse({
          verification: {
            id: verification.id,
            level: verificationResult.verificationLevel,
            status: verificationResult.status,
            completedAt: new Date(),
          },
          message: verificationResult.success
            ? 'Verification completed successfully!'
            : 'Verification failed. Please try again.',
          results: verificationResult.results,
        });
      }

      // If we get here, session is in an unexpected state
      console.error('[Complete Session] ❌ Unexpected session state:', session.status);
      return createErrorResponse('Unable to process verification session', 400);

    } catch (error) {
      console.error('[Complete Session] ❌ CRITICAL ERROR');
      console.error('[Complete Session] Error details:', error);
      if (error instanceof Error) {
        console.error('[Complete Session] Error message:', error.message);
        console.error('[Complete Session] Error stack:', error.stack);
      }

      const errorMessage = error instanceof Error
        ? error.message
        : 'Failed to complete verification session';

      return createErrorResponse(errorMessage, 500);
    }
  }
);

/**
 * GET /api/verifications/[id]/complete-session
 *
 * Not supported - use POST to complete session
 */
export async function GET() {
  return createErrorResponse('Method not allowed. Use POST to complete session.', 405);
}
