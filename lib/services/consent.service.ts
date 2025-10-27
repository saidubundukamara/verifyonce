import { ConsentType, Consent } from '@prisma/client';
import { ConsentRepository } from '../repositories/consent.repository';
import { AuditService } from './audit.service';

/**
 * ConsentService
 *
 * Business logic for GDPR consent management.
 * Handles consent tracking, withdrawal, and validation.
 * Orchestrates ConsentRepository and AuditService.
 */
export class ConsentService {
  constructor(
    private consentRepository: ConsentRepository,
    private auditService: AuditService
  ) {}

  /**
   * Record user consent
   */
  async recordConsent(
    userId: string,
    consentType: ConsentType,
    consentText: string,
    consentMethod: string,
    consentVersion: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<Consent> {
    const consent = await this.consentRepository.recordConsent(
      userId,
      consentType,
      consentText,
      consentMethod,
      consentVersion,
      ipAddress,
      userAgent
    );

    await this.auditService.logConsentGiven(
      userId,
      consent.id,
      consentType,
      ipAddress,
      userAgent
    );

    return consent;
  }

  /**
   * Withdraw consent
   */
  async withdrawConsent(userId: string, consentId: string): Promise<Consent> {
    const consent = await this.consentRepository.findById(consentId);
    if (!consent) {
      throw new Error('Consent not found');
    }

    if (consent.userId !== userId) {
      throw new Error('Unauthorized: Consent belongs to different user');
    }

    const withdrawn = await this.consentRepository.withdraw(consentId);

    await this.auditService.logConsentWithdrawn(
      userId,
      consentId,
      withdrawn.consentType
    );

    return withdrawn;
  }

  /**
   * Check if user has given consent for specific type
   */
  async hasConsent(userId: string, consentType: ConsentType): Promise<boolean> {
    return await this.consentRepository.hasConsent(userId, consentType);
  }

  /**
   * Require consent (throws error if not given)
   */
  async requireConsent(
    userId: string,
    consentType: ConsentType
  ): Promise<void> {
    const hasConsent = await this.hasConsent(userId, consentType);
    if (!hasConsent) {
      throw new Error(
        `User has not given consent for: ${consentType}. Consent is required.`
      );
    }
  }

  /**
   * Get all active consents for user
   */
  async getActiveConsents(userId: string): Promise<Consent[]> {
    return await this.consentRepository.findActiveConsents(userId);
  }

  /**
   * Get consent history for user (GDPR access request)
   */
  async getConsentHistory(userId: string): Promise<Consent[]> {
    return await this.consentRepository.findByUserId(userId);
  }

  /**
   * Record biometric consent (GDPR Article 9 - explicit consent required)
   */
  async recordBiometricConsent(
    userId: string,
    consentText: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<Consent> {
    const consentVersion = 'v1.0'; // Should be managed in config
    const consentMethod = 'checkbox'; // Could be 'button', 'signature', etc.

    return await this.recordConsent(
      userId,
      ConsentType.BIOMETRIC_PROCESSING,
      consentText,
      consentMethod,
      consentVersion,
      ipAddress,
      userAgent
    );
  }

  /**
   * Record data processing consent (GDPR Article 6)
   */
  async recordDataProcessingConsent(
    userId: string,
    consentText: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<Consent> {
    const consentVersion = 'v1.0';
    const consentMethod = 'checkbox';

    return await this.recordConsent(
      userId,
      ConsentType.DATA_PROCESSING,
      consentText,
      consentMethod,
      consentVersion,
      ipAddress,
      userAgent
    );
  }

  /**
   * Validate that required consents are in place
   */
  async validateRequiredConsents(
    userId: string,
    requiredTypes: ConsentType[]
  ): Promise<{
    valid: boolean;
    missing: ConsentType[];
  }> {
    const missing: ConsentType[] = [];

    for (const consentType of requiredTypes) {
      const hasConsent = await this.hasConsent(userId, consentType);
      if (!hasConsent) {
        missing.push(consentType);
      }
    }

    return {
      valid: missing.length === 0,
      missing,
    };
  }

  /**
   * Process expired consents (automated cleanup)
   */
  async processExpiredConsents(): Promise<number> {
    const expiredConsents =
      await this.consentRepository.findExpiredConsents();

    for (const consent of expiredConsents) {
      await this.consentRepository.withdraw(consent.id);
      await this.auditService.log({
        userId: consent.userId,
        actorType: 'system',
        action: 'CONSENT_WITHDRAWN' as any,
        resourceType: 'consent',
        resourceId: consent.id,
        description: `Consent automatically expired: ${consent.consentType}`,
        metadata: { consentType: consent.consentType, reason: 'expired' },
      });
    }

    return expiredConsents.length;
  }

  /**
   * Get consent summary for user dashboard
   */
  async getConsentSummary(userId: string): Promise<{
    total: number;
    active: number;
    withdrawn: number;
    expired: number;
    byType: Record<string, boolean>;
  }> {
    const allConsents = await this.consentRepository.findByUserId(userId);
    const activeConsents = await this.consentRepository.findActiveConsents(
      userId
    );

    const byType: Record<string, boolean> = {};
    for (const consentType of Object.values(ConsentType)) {
      byType[consentType] = await this.hasConsent(userId, consentType);
    }

    const withdrawn = allConsents.filter((c) => c.withdrawnAt !== null).length;
    const expired = allConsents.filter(
      (c) => c.expiresAt && c.expiresAt <= new Date()
    ).length;

    return {
      total: allConsents.length,
      active: activeConsents.length,
      withdrawn,
      expired,
      byType,
    };
  }
}
