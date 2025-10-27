/**
 * Repository Layer Index
 *
 * Exports all repositories for easy importing throughout the application.
 * Repositories handle pure database operations with Prisma - no business logic.
 */

export { UserRepository } from './user.repository';
export { PersonalDataRepository } from './personal-data.repository';
export { VerificationRepository } from './verification.repository';
export { AttestationRepository } from './attestation.repository';
export { DocumentRepository } from './document.repository';
export { BiometricDataRepository } from './biometric-data.repository';
export { ConsentRepository } from './consent.repository';
export { DataSubjectRequestRepository } from './data-subject-request.repository';
export { AuditLogRepository } from './audit-log.repository';
