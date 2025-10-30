/**
 * Attestation Service
 *
 * Orchestrates the creation of Solana Attestation Service (SAS) attestations
 * after successful KYC verification. Handles the 3-step process:
 * 1. Ensure credential exists
 * 2. Ensure schema exists
 * 3. Create attestation
 *
 * Integrates with database to store attestation references.
 */

import { PrismaClient, Verification, VerificationLevel } from '@prisma/client';
import { prisma as prismaSingleton } from '@/lib/prisma';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { AuditService } from '@/lib/services/audit.service';
import {
  createCredential,
  createSchema,
  createAttestation,
  verifyAttestation as verifySasAttestation,
  calculateExpiration,
  type AttestationData,
  type CredentialResult,
  type SchemaResult,
  type AttestationResult,
  KYC_SCHEMA,
} from '@/lib/solana/sas-client';
import { retryWithBackoff, enhanceError } from '@/lib/solana/retry-utils';
import { type Address } from '@solana/kit';

// ============================================================================
// TYPES
// ============================================================================

export interface CreateAttestationResult {
  attestation: {
    id: string;
    attestationId: string;
    transactionSignature: string;
    issuedAt: Date;
    expiresAt: Date;
  };
  solscanUrl: string;
}

// ============================================================================
// CREDENTIAL & SCHEMA MANAGEMENT
// ============================================================================

// Store credential and schema info in-memory for the session
// Values are loaded from environment variables set during platform initialization
let PLATFORM_CREDENTIAL: CredentialResult | null = null;
let PLATFORM_SCHEMA: SchemaResult | null = null;

/**
 * Ensure the platform credential exists
 * Credential is shared across all attestations
 * Loads from environment variables set during initialization
 */
async function ensureCredentialExists(): Promise<CredentialResult> {
  // Check if we already have a credential in memory
  if (PLATFORM_CREDENTIAL) {
    console.log('✅ Using existing platform credential');
    return PLATFORM_CREDENTIAL;
  }

  // Load from environment variables
  const credentialPda = process.env.PLATFORM_CREDENTIAL_PDA;
  const credentialBump = process.env.PLATFORM_CREDENTIAL_BUMP;

  if (!credentialPda || !credentialBump) {
    throw new Error(
      'Platform credential not initialized. Run: npx tsx scripts/init-platform-credential.ts'
    );
  }

  console.log('✅ Loading platform credential from config');

  // Reconstruct credential result from environment
  PLATFORM_CREDENTIAL = {
    credentialPda: credentialPda as Address,
    bump: parseInt(credentialBump, 10),
    signature: 'N/A (loaded from config)',
  };

  return PLATFORM_CREDENTIAL;
}

/**
 * Ensure the KYC schema exists
 * Schema is shared across all attestations
 * Loads from environment variables set during initialization
 */
async function ensureSchemaExists(credentialPda: Address): Promise<SchemaResult> {
  // Check if we already have a schema in memory
  if (PLATFORM_SCHEMA) {
    console.log('✅ Using existing KYC schema');
    return PLATFORM_SCHEMA;
  }

  // Load from environment variables
  const schemaPda = process.env.PLATFORM_SCHEMA_PDA;
  const schemaBump = process.env.PLATFORM_SCHEMA_BUMP;

  if (!schemaPda || !schemaBump) {
    throw new Error(
      'Platform schema not initialized. Run: npx tsx scripts/init-platform-credential.ts'
    );
  }

  console.log('✅ Loading KYC schema from config');

  // Reconstruct schema result from environment
  PLATFORM_SCHEMA = {
    schemaId: schemaPda,
    schemaPda: schemaPda as Address,
    bump: parseInt(schemaBump, 10),
    signature: 'N/A (loaded from config)',
  };

  return PLATFORM_SCHEMA;
}

// ============================================================================
// ATTESTATION SERVICE
// ============================================================================

export class AttestationService {
  private prisma: PrismaClient;
  private attestationRepo: AttestationRepository;
  private auditService: AuditService;

  constructor(prisma?: PrismaClient) {
    this.prisma = prisma ?? prismaSingleton;
    this.attestationRepo = new AttestationRepository(this.prisma);
    const auditLogRepo = new AuditLogRepository(this.prisma);
    this.auditService = new AuditService(auditLogRepo);
  }

  /**
   * Create attestation for a successful verification
   * This is the main entry point called after KYC verification is approved
   *
   * @param verificationId - The ID of the approved verification
   * @returns Attestation details and Solscan URL
   */
  async createAttestationForVerification(
    verificationId: string
  ): Promise<CreateAttestationResult> {
    console.log('\n🎖️  Starting attestation creation for verification:', verificationId);

    try {
      // 1. Fetch verification with user data
      const verification = await this.prisma.verification.findUnique({
        where: { id: verificationId },
        include: {
          user: {
            include: {
              personalData: true,
            },
          },
        },
      });

      if (!verification) {
        throw new Error(`Verification ${verificationId} not found`);
      }

      if (verification.status !== 'APPROVED') {
        throw new Error(`Verification ${verificationId} is not approved (status: ${verification.status})`);
      }

      // Check if attestation already exists
      const existingAttestation = await this.attestationRepo.findById(verificationId);
      if (existingAttestation) {
        console.log('ℹ️  Attestation already exists for this verification');
        return {
          attestation: {
            id: existingAttestation.id,
            attestationId: existingAttestation.attestationId,
            transactionSignature: existingAttestation.transactionSignature,
            issuedAt: existingAttestation.issuedAt,
            expiresAt: existingAttestation.expiresAt,
          },
          solscanUrl: `https://solscan.io/tx/${existingAttestation.transactionSignature}?cluster=devnet`,
        };
      }

      // 2. Ensure credential exists
      console.log('Step 1/3: Ensuring platform credential exists...');
      const credential = await ensureCredentialExists();

      // 3. Ensure schema exists
      console.log('Step 2/3: Ensuring KYC schema exists...');
      const schema = await ensureSchemaExists(credential.credentialPda);

      // 4. Build attestation data
      const attestationData = this.buildAttestationData(verification);

      // 5. Create attestation on Solana (with retry logic)
      console.log('Step 3/3: Creating attestation on Solana...');
      const userWallet = verification.user.walletAddress || '';

      const attestationResult = await retryWithBackoff(
        () =>
          createAttestation(
            userWallet as Address,
            credential.credentialPda,
            schema.schemaId,
            attestationData
          ),
        {
          maxAttempts: 3,
          initialDelayMs: 2000,
          maxDelayMs: 10000,
        }
      );

      console.log('✅ Attestation created on Solana!');
      console.log('  Transaction:', attestationResult.signature);
      console.log('  Attestation ID:', attestationResult.attestationId);

      // 6. Save to database
      console.log('Saving attestation to database...');

      const retainUntil = new Date();
      retainUntil.setFullYear(retainUntil.getFullYear() + 7); // 7 years retention

      const dbAttestation = await this.attestationRepo.create({
        user: { connect: { id: verification.userId } },
        verification: { connect: { id: verification.id } },
        attestationId: attestationResult.attestationId,
        attestationHash: attestationResult.attestationId, // Using PDA as hash
        transactionSignature: attestationResult.signature,
        schemaId: schema.schemaId,
        attestationData: attestationData as any, // Store full data as JSON
        verificationLevel: verification.verificationLevel,
        jurisdiction: attestationData.jurisdiction,
        amlCompliant: verification.amlScreeningPassed,
        riskScore: verification.riskScore,
        biometricVerified: attestationData.biometricVerified,
        issuedAt: attestationResult.issuedAt,
        expiresAt: attestationResult.expiresAt,
        isActive: true,
        retainUntil,
      });

      // 7. Audit log
      await this.auditService.log({
        userId: verification.userId,
        action: 'ATTESTATION_CREATED',
        resourceType: 'attestation',
        resourceId: dbAttestation.id,
        description: 'Attestation created on Solana blockchain',
        metadata: {
          verificationId,
          verificationLevel: verification.verificationLevel,
          transactionSignature: attestationResult.signature,
          attestationId: attestationResult.attestationId,
          schemaId: schema.schemaId,
          expiresAt: attestationResult.expiresAt.toISOString(),
        },
      });

      const solscanUrl = `https://solscan.io/tx/${attestationResult.signature}?cluster=devnet`;

      console.log('✅ Attestation creation complete!');
      console.log('  View on Solscan:', solscanUrl);

      return {
        attestation: {
          id: dbAttestation.id,
          attestationId: dbAttestation.attestationId,
          transactionSignature: dbAttestation.transactionSignature,
          issuedAt: dbAttestation.issuedAt,
          expiresAt: dbAttestation.expiresAt,
        },
        solscanUrl,
      };
    } catch (error: any) {
      console.error('❌ Error creating attestation:', error);

      // Audit log the failure
      try {
        const verification = await this.prisma.verification.findUnique({
          where: { id: verificationId },
        });

        if (verification) {
          await this.auditService.log({
            userId: verification.userId,
            action: 'ATTESTATION_CREATED',
            resourceType: 'attestation',
            description: 'Attestation creation failed',
            success: false,
            errorMessage: error.message,
            metadata: { verificationId },
          });
        }
      } catch (auditError) {
        console.error('Failed to log audit error:', auditError);
      }

      throw error;
    }
  }

  /**
   * Build attestation data from verification
   */
  private buildAttestationData(
    verification: Verification & { user: any }
  ): AttestationData {
    // Determine document types from verification
    const documentsUploaded = verification.documentsUploaded as any;
    const documentTypes: string[] = [];

    if (documentsUploaded?.governmentId) {
      documentTypes.push('GOVERNMENT_ID');
    }
    if (documentsUploaded?.selfie) {
      documentTypes.push('SELFIE');
    }
    if (documentsUploaded?.proofOfAddress) {
      documentTypes.push('PROOF_OF_ADDRESS');
    }

    // Determine if biometric verified (Enhanced + Institutional tiers have selfie)
    const biometricVerified =
      verification.verificationLevel === 'ENHANCED' ||
      verification.verificationLevel === 'INSTITUTIONAL';

    // Get jurisdiction from personal data or default to US
    const jurisdiction =
      verification.user?.personalData?.nationality || 'US';

    return {
      verificationLevel: verification.verificationLevel,
      jurisdiction,
      amlCompliant: verification.amlScreeningPassed,
      riskScore: verification.riskScore.toString(),
      biometricVerified,
      documentTypes,
      verificationProvider: verification.provider,
    };
  }

  /**
   * Verify an attestation exists and is valid
   *
   * @param attestationId - The attestation ID (PDA address)
   * @returns Verification result with details
   */
  async verifyAttestation(attestationId: string): Promise<{
    valid: boolean;
    onChain: boolean;
    attestation: any | null;
    reason?: string;
  }> {
    try {
      // Check database first
      const attestation = await this.attestationRepo.findByAttestationId(attestationId);

      if (!attestation) {
        return {
          valid: false,
          onChain: false,
          attestation: null,
          reason: 'Attestation not found in database',
        };
      }

      // Check if revoked
      if (!attestation.isActive || attestation.revokedAt) {
        return {
          valid: false,
          onChain: true,
          attestation,
          reason: 'Attestation has been revoked',
        };
      }

      // Check if expired
      if (attestation.expiresAt < new Date()) {
        return {
          valid: false,
          onChain: true,
          attestation,
          reason: 'Attestation has expired',
        };
      }

      // Verify on-chain
      const onChainValid = await verifySasAttestation(attestationId);

      if (!onChainValid) {
        return {
          valid: false,
          onChain: false,
          attestation,
          reason: 'Attestation not found on Solana blockchain',
        };
      }

      // All checks passed
      return {
        valid: true,
        onChain: true,
        attestation,
      };
    } catch (error: any) {
      console.error('Error verifying attestation:', error);
      return {
        valid: false,
        onChain: false,
        attestation: null,
        reason: `Verification error: ${error.message}`,
      };
    }
  }

  /**
   * Revoke an attestation
   *
   * @param attestationId - The attestation ID
   * @param userId - The user requesting revocation
   * @param reason - Reason for revocation
   */
  async revokeAttestation(
    attestationId: string,
    userId: string,
    reason: string
  ): Promise<void> {
    console.log('🚫 Revoking attestation:', attestationId);

    // Find attestation
    const attestation = await this.attestationRepo.findByAttestationId(attestationId);

    if (!attestation) {
      throw new Error('Attestation not found');
    }

    // Verify user owns this attestation
    if (attestation.userId !== userId) {
      throw new Error('Unauthorized: You do not own this attestation');
    }

    // Revoke in database
    await this.attestationRepo.revoke(attestation.id, reason);

    // Audit log
    await this.auditService.log({
      userId,
      action: 'ATTESTATION_REVOKED',
      resourceType: 'attestation',
      resourceId: attestation.id,
      description: `Attestation revoked: ${reason}`,
      metadata: {
        attestationId,
        reason,
        transactionSignature: attestation.transactionSignature,
      },
    });

    console.log('✅ Attestation revoked');
  }

  /**
   * Get attestation details for a user
   *
   * @param attestationId - The attestation ID
   * @param userId - The user requesting details
   * @returns Attestation details
   */
  async getAttestationDetails(attestationId: string, userId: string) {
    const attestation = await this.attestationRepo.findByAttestationId(attestationId);

    if (!attestation) {
      throw new Error('Attestation not found');
    }

    // Verify user owns this attestation
    if (attestation.userId !== userId) {
      throw new Error('Unauthorized: You do not own this attestation');
    }

    return {
      ...attestation,
      solscanUrl: `https://solscan.io/tx/${attestation.transactionSignature}?cluster=devnet`,
      status: this.getAttestationStatus(attestation),
    };
  }

  /**
   * Get attestation status
   */
  private getAttestationStatus(attestation: any): string {
    if (attestation.revokedAt || !attestation.isActive) return 'revoked';
    if (attestation.expiresAt < new Date()) return 'expired';

    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    if (attestation.expiresAt <= thirtyDaysFromNow) return 'expiring';

    return 'active';
  }
}
