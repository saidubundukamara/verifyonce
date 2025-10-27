import { AuditAction } from '@prisma/client';
import { AuditLogRepository } from '../repositories/audit-log.repository';

/**
 * AuditService
 *
 * Business logic for audit logging and GDPR accountability.
 * All user actions must be logged for compliance.
 * Orchestrates AuditLogRepository operations.
 */
export class AuditService {
  constructor(private auditLogRepository: AuditLogRepository) {}

  /**
   * Log any action for compliance
   * All logs immutable and retained for 7 years
   */
  async log(params: {
    userId?: string;
    actorId?: string;
    actorType?: 'user' | 'staff' | 'system';
    action: AuditAction;
    resourceType: string;
    resourceId?: string;
    description: string;
    metadata?: any;
    ipAddress?: string;
    userAgent?: string;
    legalBasis?: string;
    success?: boolean;
    errorMessage?: string;
  }): Promise<void> {
    await this.auditLogRepository.create({
      ...(params.userId && {
        user: {
          connect: { id: params.userId }
        }
      }),
      actorId: params.actorId,
      actorType: params.actorType || 'system',
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      description: params.description,
      metadata: params.metadata || {},
      legalBasis: params.legalBasis,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      success: params.success ?? true,
      errorMessage: params.errorMessage,
      timestamp: new Date(),
    });
  }

  /**
   * Log user data access (GDPR accountability)
   */
  async logDataAccess(
    userId: string,
    accessedBy: string,
    resourceType: string,
    purpose: string,
    ipAddress?: string
  ): Promise<void> {
    await this.log({
      userId,
      actorId: accessedBy,
      actorType: 'staff',
      action: AuditAction.DOCUMENT_VIEWED,
      resourceType,
      description: `Data accessed: ${purpose}`,
      legalBasis: 'legitimate_interest',
      metadata: { purpose },
      ipAddress,
    });
  }

  /**
   * Log user login
   */
  async logLogin(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
    success: boolean = true
  ): Promise<void> {
    await this.log({
      userId,
      actorId: userId,
      actorType: 'user',
      action: AuditAction.USER_LOGIN,
      resourceType: 'user',
      resourceId: userId,
      description: success ? 'User logged in' : 'Failed login attempt',
      ipAddress,
      userAgent,
      success,
    });
  }

  /**
   * Log user logout
   */
  async logLogout(
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.log({
      userId,
      actorId: userId,
      actorType: 'user',
      action: AuditAction.USER_LOGOUT,
      resourceType: 'user',
      resourceId: userId,
      description: 'User logged out',
      ipAddress,
      userAgent,
    });
  }

  /**
   * Log document upload
   */
  async logDocumentUpload(
    userId: string,
    documentId: string,
    documentType: string,
    ipAddress?: string
  ): Promise<void> {
    await this.log({
      userId,
      actorId: userId,
      actorType: 'user',
      action: AuditAction.DOCUMENT_UPLOADED,
      resourceType: 'document',
      resourceId: documentId,
      description: `Document uploaded: ${documentType}`,
      metadata: { documentType },
      ipAddress,
    });
  }

  /**
   * Log verification started
   */
  async logVerificationStarted(
    userId: string,
    verificationId: string,
    verificationLevel: string
  ): Promise<void> {
    await this.log({
      userId,
      actorId: userId,
      actorType: 'user',
      action: AuditAction.VERIFICATION_STARTED,
      resourceType: 'verification',
      resourceId: verificationId,
      description: `Verification started: ${verificationLevel}`,
      metadata: { verificationLevel },
    });
  }

  /**
   * Log verification completed
   */
  async logVerificationCompleted(
    userId: string,
    verificationId: string,
    status: 'approved' | 'rejected',
    reviewedBy?: string
  ): Promise<void> {
    const action =
      status === 'approved'
        ? AuditAction.VERIFICATION_APPROVED
        : AuditAction.VERIFICATION_REJECTED;

    await this.log({
      userId,
      actorId: reviewedBy || 'system',
      actorType: reviewedBy ? 'staff' : 'system',
      action,
      resourceType: 'verification',
      resourceId: verificationId,
      description: `Verification ${status}${reviewedBy ? ` by ${reviewedBy}` : ''}`,
      metadata: { status, reviewedBy },
    });
  }

  /**
   * Log attestation created
   */
  async logAttestationCreated(
    userId: string,
    attestationId: string,
    transactionSignature: string
  ): Promise<void> {
    await this.log({
      userId,
      actorId: 'system',
      actorType: 'system',
      action: AuditAction.ATTESTATION_CREATED,
      resourceType: 'attestation',
      resourceId: attestationId,
      description: 'Attestation created on blockchain',
      metadata: { transactionSignature },
    });
  }

  /**
   * Log consent given
   */
  async logConsentGiven(
    userId: string,
    consentId: string,
    consentType: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.log({
      userId,
      actorId: userId,
      actorType: 'user',
      action: AuditAction.CONSENT_GIVEN,
      resourceType: 'consent',
      resourceId: consentId,
      description: `Consent given: ${consentType}`,
      metadata: { consentType },
      ipAddress,
      userAgent,
      legalBasis: 'consent',
    });
  }

  /**
   * Log consent withdrawn
   */
  async logConsentWithdrawn(
    userId: string,
    consentId: string,
    consentType: string
  ): Promise<void> {
    await this.log({
      userId,
      actorId: userId,
      actorType: 'user',
      action: AuditAction.CONSENT_WITHDRAWN,
      resourceType: 'consent',
      resourceId: consentId,
      description: `Consent withdrawn: ${consentType}`,
      metadata: { consentType },
    });
  }

  /**
   * Log data subject request (GDPR)
   */
  async logDataSubjectRequest(
    userId: string,
    requestId: string,
    requestType: string
  ): Promise<void> {
    const actionMap: Record<string, AuditAction> = {
      ACCESS: AuditAction.DATA_ACCESS_REQUEST,
      ERASURE: AuditAction.DATA_DELETION_REQUEST,
      PORTABILITY: AuditAction.DATA_EXPORT_REQUEST,
    };

    const action =
      actionMap[requestType] || AuditAction.DATA_ACCESS_REQUEST;

    await this.log({
      userId,
      actorId: userId,
      actorType: 'user',
      action,
      resourceType: 'data_subject_request',
      resourceId: requestId,
      description: `Data subject request: ${requestType}`,
      metadata: { requestType },
      legalBasis: 'gdpr_right',
    });
  }

  /**
   * Log data deletion (GDPR Article 17)
   */
  async logDataDeletion(
    userId: string,
    reason: string,
    deletedBy: string
  ): Promise<void> {
    await this.log({
      userId,
      actorId: deletedBy,
      actorType: deletedBy === userId ? 'user' : 'staff',
      action: AuditAction.DATA_DELETED,
      resourceType: 'user',
      resourceId: userId,
      description: `User data deleted: ${reason}`,
      metadata: { reason },
      legalBasis: 'gdpr_article_17',
    });
  }

  /**
   * Log security breach
   */
  async logSecurityBreach(
    description: string,
    metadata?: any,
    userId?: string
  ): Promise<void> {
    await this.log({
      userId,
      actorType: 'system',
      action: AuditAction.SECURITY_BREACH_DETECTED,
      resourceType: 'security',
      description,
      metadata,
      success: false,
    });
  }

  /**
   * Log suspicious activity
   */
  async logSuspiciousActivity(
    userId: string,
    description: string,
    ipAddress?: string,
    metadata?: any
  ): Promise<void> {
    await this.log({
      userId,
      actorType: 'system',
      action: AuditAction.SUSPICIOUS_ACTIVITY,
      resourceType: 'security',
      description,
      metadata,
      ipAddress,
      success: false,
    });
  }

  /**
   * Get audit trail for user (for GDPR access requests)
   */
  async getUserAuditTrail(userId: string, limit: number = 1000) {
    return await this.auditLogRepository.findByUserId(userId, limit);
  }

  /**
   * Get audit statistics
   */
  async getStats(userId?: string) {
    return await this.auditLogRepository.getStats(userId);
  }

  /**
   * Search audit logs
   */
  async search(params: {
    userId?: string;
    action?: AuditAction;
    resourceType?: string;
    startDate?: Date;
    endDate?: Date;
    actorId?: string;
    success?: boolean;
    limit?: number;
    offset?: number;
  }) {
    return await this.auditLogRepository.search(params);
  }
}
