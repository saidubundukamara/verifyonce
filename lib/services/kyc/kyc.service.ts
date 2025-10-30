/**
 * KYC Service
 *
 * Business logic layer for KYC verification.
 * Orchestrates verification workflow, provider selection, and result processing.
 *
 * Responsibilities:
 * - Start verification process
 * - Route to appropriate provider
 * - Track verification status
 * - Generate attestations on success
 * - Handle errors and retries
 * - Track costs for analytics
 */

import { KYCProvider, KYCProviderFactory } from './provider.interface';
import { StripeIdentityProvider } from './stripe-identity.provider';
import { VerificationRepository } from '@/lib/repositories/verification.repository';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { DocumentRepository } from '@/lib/repositories/document.repository';
import { UserRepository } from '@/lib/repositories/user.repository';
import { PersonalDataRepository } from '@/lib/repositories/personal-data.repository';
import { AuditService } from '@/lib/services/audit.service';
import { AttestationService } from '@/lib/services/attestation.service';
import { UserService } from '@/lib/services/user.service';
import {
  VerificationRequest,
  VerificationResult,
  DocumentType,
  VerificationCost,
} from '@/lib/types/kyc.types';
import { VerificationLevel, VerificationStatus, Verification, Attestation, DocumentType as PrismaDocumentType } from '@prisma/client';
import prisma from '@/lib/prisma';

export interface StartVerificationRequest {
  userId: string;
  level: VerificationLevel;
  documentIds: string[]; // IDs of encrypted documents in our DB
}

export interface VerificationProgress {
  verificationId: string;
  status: VerificationStatus;
  progress: number; // 0-100
  currentStep: string;
  estimatedCompletion?: Date;
}

export class KYCService {
  private provider: KYCProvider;

  constructor(
    private verificationRepository: VerificationRepository,
    private attestationRepository: AttestationRepository,
    private documentRepository: DocumentRepository,
    private auditService: AuditService
  ) {
    // Initialize Stripe Identity provider
    const stripeProvider = new StripeIdentityProvider();

    // Register provider
    KYCProviderFactory.registerProvider('stripe', stripeProvider);

    // Initialize Stripe with config
    stripeProvider.initialize({
      apiKey: process.env.STRIPE_SECRET_KEY!,
      webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    });

    // Set default provider
    this.provider = KYCProviderFactory.getDefaultProvider();
  }

  /**
   * Start a new verification
   */
  async startVerification(
    request: StartVerificationRequest,
    ipAddress?: string,
    userAgent?: string
  ): Promise<Verification> {
    // Validate documents
    const documents = await this.validateDocuments(request.documentIds, request.level);

    // Create verification record
    const verification = await this.verificationRepository.create({
      user: {
        connect: { id: request.userId }
      },
      verificationLevel: request.level,
      status: 'PENDING',
      provider: 'STRIPE',
      riskLevel: 'LOW',
      riskScore: 0,
    });

    // Link documents to verification
    for (const doc of documents) {
      await this.documentRepository.update(doc.id, {
        verification: {
          connect: { id: verification.id }
        }
      });
    }

    // Log verification start
    await this.auditService.logVerificationStarted(
      request.userId,
      verification.id,
      request.level
    );

    // Start async verification process
    this.processVerification(verification.id, request.userId, documents).catch(error => {
      console.error('Background verification failed:', error);
      // Update verification status to rejected
      this.verificationRepository.update(verification.id, {
        status: 'REJECTED',
        completedAt: new Date(),
      });
    });

    return verification;
  }

  /**
   * Process verification (async)
   */
  private async processVerification(
    verificationId: string,
    userId: string,
    documents: any[]
  ): Promise<void> {
    try {
      // Update status to processing
      await this.verificationRepository.update(verificationId, {
        status: 'PROCESSING',
      });

      // Get verification details
      const verification = await this.verificationRepository.findById(verificationId);
      if (!verification) {
        throw new Error('Verification not found');
      }

      // Prepare verification request
      const verificationRequest: VerificationRequest = {
        userId,
        verificationId,
        level: verification.verificationLevel,
        documents: documents.map(doc => ({
          type: this.mapDocumentType(doc.documentType),
          data: doc.encryptedData,
          metadata: {
            filename: doc.filename,
            mimeType: doc.mimeType,
            size: doc.fileSize,
            uploadedAt: doc.uploadedAt,
          },
        })),
        personalInfo: {
          // This would come from PersonalData table
          // TODO: Fetch from PersonalDataRepository
        },
        options: {
          amlCheck: true,
          biometricCheck: verification.verificationLevel !== 'BASIC',
          addressVerification: verification.verificationLevel === 'ENHANCED' || verification.verificationLevel === 'INSTITUTIONAL',
        },
      };

      // Call provider
      const result = await this.provider.verifyIdentity(verificationRequest);

      // Update verification with results
      await this.updateVerificationWithResult(verificationId, result);

      // If successful, generate attestation
      if (result.success && result.status === 'APPROVED') {
        await this.generateAttestation(userId, verificationId, result);
      }

      // Track cost
      await this.trackVerificationCost(verificationId, verification.verificationLevel, result);

      // Log completion
      await this.auditService.logVerificationCompleted(
        userId,
        verificationId,
        result.success ? 'approved' : 'rejected'
      );
    } catch (error) {
      console.error('Verification processing failed:', error);

      await this.verificationRepository.update(verificationId, {
        status: 'REJECTED',
        completedAt: new Date(),
      });

      await this.auditService.logVerificationCompleted(
        userId,
        verificationId,
        'rejected'
      );

      throw error;
    }
  }

  /**
   * Get verification status
   */
  async getVerificationStatus(verificationId: string): Promise<VerificationProgress> {
    const verification = await this.verificationRepository.findById(verificationId);

    if (!verification) {
      throw new Error('Verification not found');
    }

    // Calculate progress based on status
    const progressMap: Record<VerificationStatus, number> = {
      PENDING: 10,
      PROCESSING: 50,
      APPROVED: 100,
      REJECTED: 100,
      EXPIRED: 100,
    };

    const stepMap: Record<VerificationStatus, string> = {
      PENDING: 'Waiting to start',
      PROCESSING: 'Verifying documents',
      APPROVED: 'Approved',
      REJECTED: 'Rejected',
      EXPIRED: 'Expired',
    };

    return {
      verificationId: verification.id,
      status: verification.status,
      progress: progressMap[verification.status] || 0,
      currentStep: stepMap[verification.status] || 'Unknown',
      estimatedCompletion: verification.completedAt || undefined,
    };
  }

  /**
   * Handle webhook from provider
   */
  async handleProviderWebhook(
    provider: string,
    rawBody: string,
    signature: string
  ): Promise<void> {
    console.log('[KYC Service] Processing webhook from provider:', provider);

    const providerInstance = KYCProviderFactory.getProvider(provider);

    const result = await providerInstance.handleWebhook(rawBody, signature);

    if (!result) {
      console.log('[KYC Service] Webhook ignored (not a completion event)');
      return;
    }

    console.log('[KYC Service] Webhook processed, verification result:', result.status);

    // Find verification by provider ID
    const verification = await this.verificationRepository.findByProviderVerificationId(
      result.providerVerificationId
    );

    if (!verification) {
      console.error('Verification not found for provider ID:', result.providerVerificationId);
      return;
    }

    // Update verification
    await this.updateVerificationWithResult(verification.id, result);

    // Generate attestation if approved
    if (result.success && result.status === 'APPROVED') {
      await this.generateAttestation(verification.userId, verification.id, result);

      // Mark user as verified
      console.log('[KYC Service] Marking user as verified...');
      const userRepository = new UserRepository(prisma);
      const personalDataRepository = new PersonalDataRepository(prisma);
      const userService = new UserService(
        userRepository,
        personalDataRepository,
        this.auditService
      );
      await userService.markAsVerified(verification.userId);
      console.log('[KYC Service] ✅ User marked as verified');
    }
  }

  /**
   * Get cost estimate for verification level
   */
  async getEstimatedCost(level: VerificationLevel): Promise<{
    providerCost: number;
    ourPrice: number;
    margin: number;
    marginPercentage: number;
  }> {
    const providerCost = await this.provider.getEstimatedCost(level);

    const pricing = {
      BASIC: 5,
      ENHANCED: 15,
      INSTITUTIONAL: 50,
    };

    const ourPrice = pricing[level];
    const margin = ourPrice - providerCost;
    const marginPercentage = (margin / ourPrice) * 100;

    return {
      providerCost,
      ourPrice,
      margin,
      marginPercentage,
    };
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  private async validateDocuments(documentIds: string[], level: VerificationLevel): Promise<any[]> {
    const documents = await Promise.all(
      documentIds.map(id => this.documentRepository.findById(id))
    );

    // Check all documents exist
    const missingDocs = documents.filter(doc => !doc);
    if (missingDocs.length > 0) {
      throw new Error('Some documents not found');
    }

    // Validate required documents for tier
    const requiredTypes = this.getRequiredDocumentTypes(level);
    const providedTypes = documents.map(doc => doc!.documentType);

    for (const requiredType of requiredTypes) {
      if (!providedTypes.includes(requiredType)) {
        throw new Error(`Missing required document type: ${requiredType}`);
      }
    }

    return documents.filter(doc => doc !== null);
  }

  private getRequiredDocumentTypes(level: VerificationLevel): PrismaDocumentType[] {
    const base: PrismaDocumentType[] = ['NATIONAL_ID'];

    if (level === 'ENHANCED' || level === 'INSTITUTIONAL') {
      return [...base, 'SELFIE', 'PROOF_OF_ADDRESS'];
    }

    return base;
  }

  private mapDocumentType(type: string): DocumentType {
    const typeMap: Record<string, DocumentType> = {
      GOVERNMENT_ID: DocumentType.GOVERNMENT_ID,
      PASSPORT: DocumentType.PASSPORT,
      DRIVERS_LICENSE: DocumentType.DRIVERS_LICENSE,
      NATIONAL_ID: DocumentType.NATIONAL_ID,
      SELFIE: DocumentType.SELFIE,
      PROOF_OF_ADDRESS: DocumentType.PROOF_OF_ADDRESS,
    };

    return typeMap[type] || DocumentType.GOVERNMENT_ID;
  }

  private async updateVerificationWithResult(
    verificationId: string,
    result: VerificationResult
  ): Promise<void> {
    await this.verificationRepository.update(verificationId, {
      status: result.status,
      providerReference: result.providerVerificationId,
      amlScreeningPassed: result.results.amlClear || false,
      riskScore: result.results.riskScore || 0,
      riskLevel: result.results.riskScore && result.results.riskScore > 50 ? 'HIGH' : 'LOW',
    });
  }

  private async generateAttestation(
    userId: string,
    verificationId: string,
    result: VerificationResult
  ): Promise<void> {
    console.log('\n🎖️  Starting attestation generation...');
    console.log('  User ID:', userId);
    console.log('  Verification ID:', verificationId);
    console.log('  Verification Level:', result.verificationLevel);

    try {
      // Create attestation service
      const attestationService = new AttestationService();

      // Create attestation on Solana and store in database
      const attestationResult = await attestationService.createAttestationForVerification(
        verificationId
      );

      console.log('✅ Attestation created successfully!');
      console.log('  Attestation ID:', attestationResult.attestation.attestationId);
      console.log('  Transaction:', attestationResult.attestation.transactionSignature);
      console.log('  Solscan:', attestationResult.solscanUrl);

    } catch (error: any) {
      console.error('❌ Failed to create attestation:', error);
      console.error('  Error message:', error.message);

      // Don't throw - we don't want verification to fail if attestation creation fails
      // The attestation can be created later via a retry mechanism
      console.log('⚠️  Verification approved but attestation creation failed');
      console.log('  Attestation can be retried later');

      // Log the error for manual intervention
      await this.auditService.log({
        userId,
        action: 'ATTESTATION_CREATED',
        resourceType: 'attestation',
        description: 'Attestation creation failed but verification approved',
        success: false,
        errorMessage: error.message,
        metadata: {
          verificationId,
          verificationLevel: result.verificationLevel,
        },
      });
    }
  }

  private async trackVerificationCost(
    verificationId: string,
    level: VerificationLevel,
    result: VerificationResult
  ): Promise<void> {
    const pricing = {
      BASIC: 5,
      ENHANCED: 15,
      INSTITUTIONAL: 50,
    };

    const revenue = pricing[level];
    const cost = result.metadata.providerCost;
    const margin = revenue - cost;
    const marginPercentage = (margin / revenue) * 100;

    // TODO: Store in cost tracking table for analytics
    console.log('💰 Verification Cost Tracking:', {
      verificationId,
      level,
      provider: result.metadata.provider,
      cost,
      revenue,
      margin,
      marginPercentage: `${marginPercentage.toFixed(2)}%`,
    });
  }
}
