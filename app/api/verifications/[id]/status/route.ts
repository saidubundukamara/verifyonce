import { NextRequest } from 'next/server';
import {
  withAuth,
  createSuccessResponse,
  createErrorResponse,
} from '@/lib/middleware/auth';
import { VerificationRepository } from '@/lib/repositories/verification.repository';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { DocumentRepository } from '@/lib/repositories/document.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { KYCService } from '@/lib/services/kyc/kyc.service';
import { AuditService } from '@/lib/services/audit.service';
import prisma from '@/lib/prisma';

/**
 * GET /api/verifications/[id]/status
 *
 * Get the current status of a verification.
 *
 * Protected route - requires authentication
 * Users can only check status of their own verifications
 */
export const GET = withAuth(
  async (request: NextRequest, { params, userId }: { params: { id: string }; userId: string }) => {
    try {
      const verificationId = params.id;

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

      // Authorization check
      if (verification.userId !== userId) {
        return createErrorResponse('Unauthorized: This verification does not belong to you', 403);
      }

      // Get detailed status
      const kycService = new KYCService(
        verificationRepository,
        attestationRepository,
        documentRepository,
        auditService
      );

      const status = await kycService.getVerificationStatus(verificationId);

      // Get cost estimate
      const costEstimate = await kycService.getEstimatedCost(verification.verificationLevel);

      return createSuccessResponse({
        verification: {
          id: verification.id,
          level: verification.verificationLevel,
          status: verification.status,
          progress: status.progress,
          currentStep: status.currentStep,
          estimatedCompletion: status.estimatedCompletion,
          startedAt: verification.startedAt,
          completedAt: verification.completedAt,
        },
        cost: {
          charged: costEstimate.ourPrice,
          currency: 'USD',
        },
      });
    } catch (error) {
      console.error('Get verification status error:', error);
      return createErrorResponse('Failed to get verification status', 500);
    }
  }
);

/**
 * POST /api/verifications/[id]/status
 *
 * Not supported - use GET to check status
 */
export async function POST() {
  return createErrorResponse('Method not allowed. Use GET to check status.', 405);
}
