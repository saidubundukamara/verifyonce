import { addDays, addYears } from 'date-fns';
import { UserRepository } from '../repositories/user.repository';
import { PersonalDataRepository } from '../repositories/personal-data.repository';
import { BiometricDataRepository } from '../repositories/biometric-data.repository';
import { VerificationRepository } from '../repositories/verification.repository';
import { AttestationRepository } from '../repositories/attestation.repository';
import { DocumentRepository} from '../repositories/document.repository';
import { ConsentRepository } from '../repositories/consent.repository';
import { AuditService } from './audit.service';
import { AuditAction } from '@prisma/client';

/**
 * DataRetentionService
 *
 * Handles automated data retention and deletion per GDPR requirements.
 * Business logic for:
 * - Setting retention periods based on data type
 * - Automated deletion of expired data
 * - GDPR Article 17 (Right to Erasure) implementation
 *
 * Retention Periods:
 * - Biometric data: 90 days (BIPA compliance)
 * - Verifications: 7 years (AML/KYC regulations)
 * - Attestations: 7 years (linked to verifications)
 * - Inactive users: 3 years warning, then deletion
 */
export class DataRetentionService {
  constructor(
    private userRepository: UserRepository,
    private personalDataRepository: PersonalDataRepository,
    private biometricDataRepository: BiometricDataRepository,
    private verificationRepository: VerificationRepository,
    private attestationRepository: AttestationRepository,
    private documentRepository: DocumentRepository,
    private consentRepository: ConsentRepository,
    private auditService: AuditService
  ) {}

  /**
   * Set retention periods when data is created
   * Per Data Retention Policy
   */
  async setRetentionPeriods(
    userId: string,
    verificationType: 'BASIC' | 'ENHANCED' | 'INSTITUTIONAL'
  ): Promise<void> {
    const now = new Date();

    // Biometric data: 90 days max (BIPA compliance)
    // This would be set when biometric data is created
    // BiometricData has deleteAt field set automatically

    // Verifications: 7 years (AML/KYC compliance)
    const verifications = await this.verificationRepository.findByUserId(
      userId
    );
    for (const verification of verifications) {
      if (!verification.retainUntil && verification.completedAt) {
        const retainUntil = addYears(verification.completedAt, 7);
        await this.verificationRepository.setRetentionPeriod(
          verification.id,
          retainUntil
        );
      }
    }

    // Attestations: 7 years (linked to verifications)
    const attestations = await this.attestationRepository.findByUserId(userId);
    for (const attestation of attestations) {
      if (!attestation.retainUntil) {
        const retainUntil = addYears(now, 7);
        await this.attestationRepository.setRetentionPeriod(
          attestation.id,
          retainUntil
        );
      }
    }
  }

  /**
   * Daily cron job: Delete expired data
   * Run at 2 AM daily
   * Should be called by a cron job or scheduled task
   */
  async deleteExpiredData(): Promise<{
    biometricsDeleted: number;
    documentsDeleted: number;
    usersDeleted: number;
  }> {
    const now = new Date();

    // Delete biometric data older than 90 days
    const biometricsToDelete =
      await this.biometricDataRepository.findScheduledForDeletion();
    let biometricsDeleted = 0;

    for (const biometric of biometricsToDelete) {
      await this.biometricDataRepository.delete(biometric.id);
      await this.auditService.log({
        userId: biometric.userId,
        actorType: 'system',
        action: AuditAction.BIOMETRIC_DELETED,
        resourceType: 'biometric_data',
        resourceId: biometric.id,
        description: 'Biometric data automatically deleted (90-day retention)',
        legalBasis: 'bipa_compliance',
      });
      biometricsDeleted++;
    }

    console.log(`Deleted ${biometricsDeleted} expired biometric records`);

    // Delete documents past retention period
    const documentsToDelete =
      await this.documentRepository.findScheduledForDeletion();
    let documentsDeleted = 0;

    for (const document of documentsToDelete) {
      await this.documentRepository.delete(document.id);
      await this.auditService.log({
        userId: document.userId,
        actorType: 'system',
        action: AuditAction.DOCUMENT_DELETED,
        resourceType: 'document',
        resourceId: document.id,
        description: 'Document automatically deleted (retention period expired)',
      });
      documentsDeleted++;
    }

    console.log(`Deleted ${documentsDeleted} expired documents`);

    // Soft delete users inactive for 3+ years (with 30 day warning)
    const threeYearsAgo = addYears(now, -3);
    const inactiveUsers =
      await this.userRepository.findInactiveUsers(3 * 365);
    let usersDeleted = 0;

    for (const user of inactiveUsers) {
      if (user.updatedAt <= threeYearsAgo && !user.deletedAt) {
        // TODO: Send warning email 30 days before deletion
        // For now, just soft delete
        await this.userRepository.softDelete(user.id);
        await this.auditService.log({
          userId: user.id,
          actorType: 'system',
          action: AuditAction.USER_DELETED,
          resourceType: 'user',
          resourceId: user.id,
          description: 'User soft deleted due to 3+ years inactivity',
        });
        usersDeleted++;
      }
    }

    console.log(`Soft deleted ${usersDeleted} inactive users`);

    return {
      biometricsDeleted,
      documentsDeleted,
      usersDeleted,
    };
  }

  /**
   * Delete user data (GDPR Article 17)
   * Returns what was deleted and what must be retained
   */
  async deleteUserData(userId: string): Promise<{
    deleted: string[];
    retained: string[];
    reason: string;
  }> {
    const now = new Date();
    const deleted: string[] = [];
    const retained: string[] = [];

    // Check if retention period has expired
    const verifications =
      await this.verificationRepository.findByUserId(userId);

    const hasActiveRetention = verifications.some(
      (v) => v.retainUntil && v.retainUntil > now
    );

    if (hasActiveRetention) {
      // Partial deletion: Delete what we can, retain what we must

      // Delete immediately deletable data
      const biometricsCount =
        await this.biometricDataRepository.deleteByUserId(userId);
      if (biometricsCount > 0) {
        deleted.push('biometric_data');
      }

      const consentsCount = await this.consentRepository.deleteByUserId(userId);
      if (consentsCount > 0) {
        deleted.push('consents');
      }

      // Soft delete user (anonymize PII)
      await this.userRepository.softDelete(userId);
      deleted.push('user_account (anonymized)');

      // Delete personal data
      const personalData =
        await this.personalDataRepository.findByUserId(userId);
      if (personalData) {
        await this.personalDataRepository.delete(userId);
        deleted.push('personal_data');
      }

      // Retain for compliance
      retained.push('verifications (AML/KYC - 7 year retention)');
      retained.push('attestations (linked to retained verifications)');
      retained.push('audit_logs (compliance requirement)');

      await this.auditService.logDataDeletion(
        userId,
        'Partial deletion: AML/KYC retention period not yet expired',
        'system'
      );

      return {
        deleted,
        retained,
        reason:
          'AML/KYC retention period not yet expired. Data will be fully deleted after retention period.',
      };
    } else {
      // Full deletion: Everything can be removed

      // Delete all user-related data (cascades)
      await this.userRepository.hardDelete(userId);

      deleted.push('user');
      deleted.push('personal_data');
      deleted.push('documents');
      deleted.push('verifications');
      deleted.push('attestations (off-chain link)');
      deleted.push('biometric_data');
      deleted.push('consents');

      // Keep minimal deletion audit record
      await this.auditService.log({
        actorType: 'system',
        action: AuditAction.DATA_DELETED,
        resourceType: 'user',
        resourceId: userId,
        description: 'User data fully deleted per GDPR Article 17',
        metadata: { deleted, fullDeletion: true },
        legalBasis: 'gdpr_article_17',
      });

      return {
        deleted,
        retained: ['Deletion audit record (compliance proof)'],
        reason:
          'Full deletion completed. On-chain attestation hash remains but cannot identify user.',
      };
    }
  }

  /**
   * Schedule biometric data for deletion (90 days from verification)
   */
  scheduleBiometricDeletion(verifiedAt: Date): Date {
    return addDays(verifiedAt, 90);
  }

  /**
   * Calculate verification retention expiry (7 years from completion)
   */
  calculateVerificationRetention(completedAt: Date): Date {
    return addYears(completedAt, 7);
  }

  /**
   * Calculate attestation retention expiry (7 years from issuance)
   */
  calculateAttestationRetention(issuedAt: Date): Date {
    return addYears(issuedAt, 7);
  }

  /**
   * Check if retention period has expired
   */
  hasRetentionExpired(retainUntil: Date): boolean {
    return retainUntil <= new Date();
  }

  /**
   * Get retention statistics for admin dashboard
   */
  async getRetentionStats(): Promise<{
    biometricsScheduledForDeletion: number;
    documentsScheduledForDeletion: number;
    verificationsRetained: number;
    attestationsRetained: number;
  }> {
    const [
      biometricsScheduled,
      documentsScheduled,
      verifications,
      attestations,
    ] = await Promise.all([
      this.biometricDataRepository.findScheduledForDeletion(),
      this.documentRepository.findScheduledForDeletion(),
      this.verificationRepository.findExpiredRetentions(),
      this.attestationRepository.findExpiredRetentions(),
    ]);

    return {
      biometricsScheduledForDeletion: biometricsScheduled.length,
      documentsScheduledForDeletion: documentsScheduled.length,
      verificationsRetained: verifications.length,
      attestationsRetained: attestations.length,
    };
  }
}
