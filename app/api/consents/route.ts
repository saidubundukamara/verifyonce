import { NextRequest } from 'next/server';
import {
  withAuth,
  createSuccessResponse,
  createErrorResponse,
  getClientIp,
  getUserAgent,
} from '@/lib/middleware/auth';
import { ConsentRepository } from '@/lib/repositories/consent.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { ConsentService } from '@/lib/services/consent.service';
import { AuditService } from '@/lib/services/audit.service';
import { ConsentType } from '@prisma/client';
import prisma from '@/lib/prisma';

/**
 * GET /api/consents
 *
 * Get user's consent summary and active consents.
 * Protected route - requires valid Privy authentication.
 */
export const GET = withAuth(async (request: NextRequest, { userId }) => {
  try {
    // IMPORTANT: userId from withAuth is the Privy user ID, not the database user ID
    // Resolve database user ID first
    const user = await prisma.user.findUnique({
      where: { privyUserId: userId },
      select: { id: true },
    });

    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    // Initialize repositories and services
    const consentRepository = new ConsentRepository(prisma);
    const auditLogRepository = new AuditLogRepository(prisma);
    const auditService = new AuditService(auditLogRepository);
    const consentService = new ConsentService(consentRepository, auditService);

    // Get consent summary using database user ID
    const summary = await consentService.getConsentSummary(user.id);
    const activeConsents = await consentService.getActiveConsents(user.id);
    const history = await consentService.getConsentHistory(user.id);

    return createSuccessResponse({
      summary,
      active: activeConsents,
      history,
    });
  } catch (error) {
    console.error('Error fetching consents:', error);
    return createErrorResponse('Internal server error', 500);
  }
});

/**
 * POST /api/consents
 *
 * Record a new consent.
 * Protected route - requires valid Privy authentication.
 */
export const POST = withAuth(async (request: NextRequest, { userId }) => {
  try {
    const body = await request.json();
    const { consentType } = body;

    // Validate consent type
    if (!consentType || !Object.values(ConsentType).includes(consentType)) {
      return createErrorResponse('Invalid consent type', 400);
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

    // Get client info for audit
    const ipAddress = getClientIp(request);
    const userAgent = getUserAgent(request);

    // Initialize repositories and services
    const consentRepository = new ConsentRepository(prisma);
    const auditLogRepository = new AuditLogRepository(prisma);
    const auditService = new AuditService(auditLogRepository);
    const consentService = new ConsentService(consentRepository, auditService);

    // Get consent text based on type
    const consentTexts: Record<string, string> = {
      BIOMETRIC_PROCESSING:
        'I consent to the processing of my biometric data for identity verification purposes, as required by GDPR Article 9.',
      DATA_PROCESSING:
        'I consent to the processing of my personal data for identity verification and platform services, as per GDPR Article 6.',
      MARKETING_EMAIL:
        'I consent to receive marketing emails about product updates and special offers.',
      MARKETING_SMS:
        'I consent to receive SMS notifications about product updates.',
      ANALYTICS_COOKIES:
        'I consent to the use of analytics cookies to help improve the platform.',
      THIRD_PARTY_SHARING:
        'I consent to sharing my verification data with authorized partner services.',
      DATA_RETENTION:
        'I understand and consent to the data retention policies as outlined in the Privacy Policy.',
    };

    const consentText = consentTexts[consentType] || 'User consent for ' + consentType;

    // Record consent using database user ID
    const consent = await consentService.recordConsent(
      user.id,
      consentType,
      consentText,
      'checkbox', // consent method
      'v1.0', // consent version
      ipAddress,
      userAgent
    );

    return createSuccessResponse({
      consent,
      message: 'Consent recorded successfully',
    });
  } catch (error) {
    console.error('Error recording consent:', error);
    return createErrorResponse('Internal server error', 500);
  }
});

/**
 * DELETE /api/consents
 *
 * Withdraw a consent.
 * Protected route - requires valid Privy authentication.
 */
export const DELETE = withAuth(async (request: NextRequest, { userId }) => {
  try {
    const body = await request.json();
    const { consentType } = body;

    // Validate consent type
    if (!consentType || !Object.values(ConsentType).includes(consentType)) {
      return createErrorResponse('Invalid consent type', 400);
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

    // Initialize repositories and services
    const consentRepository = new ConsentRepository(prisma);
    const auditLogRepository = new AuditLogRepository(prisma);
    const auditService = new AuditService(auditLogRepository);
    const consentService = new ConsentService(consentRepository, auditService);

    // Find the active consent using database user ID
    const existingConsent = await consentRepository.findByUserAndType(
      user.id,
      consentType
    );

    if (!existingConsent) {
      return createErrorResponse('Consent not found', 404);
    }

    if (!existingConsent.consentGiven || existingConsent.withdrawnAt) {
      return createErrorResponse('Consent already withdrawn', 400);
    }

    // Withdraw consent using database user ID
    const withdrawn = await consentService.withdrawConsent(user.id, existingConsent.id);

    return createSuccessResponse({
      consent: withdrawn,
      message: 'Consent withdrawn successfully',
    });
  } catch (error) {
    console.error('Error withdrawing consent:', error);
    return createErrorResponse('Internal server error', 500);
  }
});
