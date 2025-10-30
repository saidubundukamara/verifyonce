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
import { KYCService } from '@/lib/services/kyc/kyc.service';
import { AuditService } from '@/lib/services/audit.service';
import { VerificationLevel } from '@prisma/client';
import prisma from '@/lib/prisma';

/**
 * POST /api/verifications/start
 *
 * Start a new KYC verification.
 *
 * Body:
 * - level: VerificationLevel (BASIC, ENHANCED, INSTITUTIONAL)
 * - documentIds: string[] - IDs of uploaded documents
 *
 * Protected route - requires authentication
 */
export const POST = withAuth(async (request: NextRequest, { userId }) => {
  try {
    const body = await request.json();
    const { level, documentIds } = body;

    // Validate level
    if (!level || !['BASIC', 'ENHANCED', 'INSTITUTIONAL'].includes(level)) {
      return createErrorResponse(
        'Invalid verification level. Must be BASIC, ENHANCED, or INSTITUTIONAL',
        400
      );
    }

    // Validate documentIds
    if (!documentIds || !Array.isArray(documentIds) || documentIds.length === 0) {
      return createErrorResponse('At least one document is required', 400);
    }

    // IMPORTANT: userId from withAuth is the Privy user ID, not the database user ID
    // Resolve database user ID first
    const user = await prisma.user.findUnique({
      where: { privyUserId: userId },
      select: { id: true },
    });

    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    const dbUserId = user.id;

    // Check for existing pending or in-progress verifications
    const verificationRepository = new VerificationRepository(prisma);
    const existingVerifications = await verificationRepository.findByUserId(dbUserId);

    const hasActiveVerification = existingVerifications.some(
      v => ['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'UNDER_REVIEW'].includes(v.status)
    );

    if (hasActiveVerification) {
      return createErrorResponse(
        'You already have an active verification in progress. Please wait for it to complete.',
        400
      );
    }

    // Initialize services
    const attestationRepository = new AttestationRepository(prisma);
    const documentRepository = new DocumentRepository(prisma);
    const auditLogRepository = new AuditLogRepository(prisma);
    const auditService = new AuditService(auditLogRepository);

    const kycService = new KYCService(
      verificationRepository,
      attestationRepository,
      documentRepository,
      auditService
    );

    // Start verification (use database user ID)
    const verification = await kycService.startVerification(
      {
        userId: dbUserId,
        level: level as VerificationLevel,
        documentIds,
      },
      getClientIp(request),
      getUserAgent(request)
    );

    return createSuccessResponse({
      verification: {
        id: verification.id,
        level: verification.verificationLevel,
        status: verification.status,
        startedAt: verification.startedAt,
      },
      message: 'Verification started successfully. Processing will begin shortly.',
    });
  } catch (error) {
    console.error('Start verification error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Failed to start verification';

    return createErrorResponse(errorMessage, 500);
  }
});

/**
 * GET /api/verifications/start
 *
 * Not supported - use POST to start verification
 */
export async function GET() {
  return createErrorResponse('Method not allowed. Use POST to start verification.', 405);
}
