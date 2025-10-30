/**
 * Stripe Identity KYC Provider
 *
 * Implementation of KYC verification using Stripe Identity.
 * Stripe Identity provides document and selfie verification with excellent
 * pricing ($1.50 per verification) and developer experience.
 *
 * Features:
 * - Government ID verification
 * - Selfie verification with liveness detection
 * - Address verification
 * - Automated fraud detection
 *
 * Cost Structure:
 * - All verifications: $1.50 (flat rate)
 * - No setup fees
 * - No monthly minimums
 *
 * Documentation: https://stripe.com/docs/identity
 */

import Stripe from 'stripe';
import { KYCProvider } from './provider.interface';
import {
  VerificationRequest,
  VerificationResult,
  AMLRequest,
  AMLResult,
  BiometricRequest,
  BiometricResult,
  VerificationStatusResponse,
  ProviderCapabilities,
  DocumentType,
} from '@/lib/types/kyc.types';
import { VerificationLevel, VerificationStatus } from '@prisma/client';

interface StripeIdentityConfig {
  apiKey: string;
  webhookSecret?: string;
}

export class StripeIdentityProvider extends KYCProvider {
  readonly name = 'stripe';

  readonly capabilities: ProviderCapabilities = {
    supportsBasicVerification: true,
    supportsEnhancedVerification: true,
    supportsInstitutionalVerification: true,
    supportsBiometric: true,
    supportsAML: false, // Stripe Identity doesn't do AML - we'd need to add another service
    supportsAddressVerification: true,
    supportsWebhooks: true,
    supportedDocumentTypes: [
      DocumentType.GOVERNMENT_ID,
      DocumentType.PASSPORT,
      DocumentType.DRIVERS_LICENSE,
      DocumentType.SELFIE,
    ],
    supportedCountries: [
      'US', 'CA', 'GB', 'AU', 'NZ', 'DE', 'FR', 'IT', 'ES', 'NL', 'SE', 'NO',
      'DK', 'FI', 'IE', 'AT', 'BE', 'CH', 'PT', 'PL', 'CZ', 'GR', 'HU', 'RO',
      // Stripe supports 100+ countries
    ],
    averageProcessingTime: 10, // minutes (usually instant)
    costPerVerification: {
      basic: 1.50, // Flat rate for all verifications
      enhanced: 1.50,
      institutional: 1.50,
    },
  };

  private stripe?: Stripe;
  private webhookSecret?: string;

  async initialize(config: StripeIdentityConfig): Promise<void> {
    if (!config.apiKey) {
      throw new Error('Stripe API key is required');
    }

    this.stripe = new Stripe(config.apiKey, {
      apiVersion: '2025-09-30.clover',
    });

    this.webhookSecret = config.webhookSecret;

    // Test connection
    const isHealthy = await this.healthCheck();
    if (!isHealthy) {
      throw new Error('Stripe API is not accessible');
    }

    console.log('✅ Stripe Identity Provider initialized');
  }

  async verifyIdentity(request: VerificationRequest): Promise<VerificationResult> {
    this.ensureInitialized();

    const startTime = Date.now();

    try {
      // Create Verification Session
      const session = await this.stripe!.identity.verificationSessions.create({
        type: 'document',
        metadata: {
          userId: request.userId,
          verificationId: request.verificationId,
          level: request.level,
        },
        options: {
          document: {
            // Require specific document types based on tier
            allowed_types: this.getAllowedDocumentTypes(request.level),
            require_live_capture: request.level !== 'BASIC',
            require_matching_selfie: request.level !== 'BASIC',
          },
        },
      });

      console.log('✅ Stripe verification session created:', session.id);

      // Note: In production, the user would complete verification via Stripe's hosted page
      // For now, we return a pending status
      const result: VerificationResult = {
        success: false, // Not yet verified
        providerVerificationId: session.id,
        status: 'PENDING',
        verificationLevel: request.level,
        results: {
          identityVerified: false,
          documentAuthentic: false,
        },
        metadata: {
          provider: this.name,
          providerCost: this.capabilities.costPerVerification.basic,
          processingTime: Date.now() - startTime,
          completedAt: new Date(),
        },
      };

      return result;
    } catch (error) {
      console.error('Stripe verification failed:', error);

      return {
        success: false,
        providerVerificationId: '',
        status: 'REJECTED',
        verificationLevel: request.level,
        results: {
          identityVerified: false,
          documentAuthentic: false,
        },
        metadata: {
          provider: this.name,
          providerCost: this.capabilities.costPerVerification.basic,
          processingTime: Date.now() - startTime,
          completedAt: new Date(),
        },
        error: {
          code: error instanceof Error ? error.message : 'UNKNOWN_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error occurred',
          details: error,
          retryable: false,
        },
      };
    }
  }

  async checkAML(request: AMLRequest): Promise<AMLResult> {
    // Stripe Identity doesn't provide AML screening
    // You would need to integrate with a separate AML provider like:
    // - ComplyAdvantage
    // - Dow Jones Risk & Compliance
    // - LexisNexis
    console.warn('Stripe Identity does not support AML screening. Consider adding a dedicated AML provider.');

    // Return safe default (requires manual review)
    return {
      clear: false,
      riskScore: 50, // Medium risk - manual review recommended
      sanctionsMatch: false,
      pepMatch: false,
      adverseMediaMatch: false,
      details: [],
    };
  }

  async verifyBiometric(request: BiometricRequest): Promise<BiometricResult> {
    // Stripe handles biometric verification automatically as part of the verification session
    // when require_matching_selfie is enabled
    console.log('Biometric verification handled automatically by Stripe verification session');

    return {
      match: false, // Will be updated via webhook
      matchScore: 0,
      faceDetected: false,
      qualityScore: 0,
    };
  }

  async getVerificationStatus(providerVerificationId: string): Promise<VerificationStatusResponse> {
    this.ensureInitialized();

    try {
      const session = await this.stripe!.identity.verificationSessions.retrieve(
        providerVerificationId
      );

      return {
        verificationId: providerVerificationId,
        status: this.mapStripeStatus(session.status),
        progress: this.calculateProgress(session.status),
        estimatedCompletion: session.last_error ? undefined : new Date(Date.now() + 10 * 60 * 1000),
        currentStep: this.getStatusMessage(session.status),
      };
    } catch (error) {
      console.error('Failed to get Stripe verification status:', error);
      throw error;
    }
  }

  async handleWebhook(rawBody: string, signature: string): Promise<VerificationResult | null> {
    this.ensureInitialized();

    if (!this.webhookSecret) {
      console.error('[Stripe Provider] Webhook secret not configured');
      return null;
    }

    try {
      // Verify webhook signature and parse event
      // constructEvent does both signature verification AND JSON parsing
      // It must receive the raw body string to match the signature
      const event = this.stripe!.webhooks.constructEvent(
        rawBody,
        signature,
        this.webhookSecret
      );

      console.log('[Stripe Provider] ✓ Webhook signature verified');
      console.log('[Stripe Provider] Event type:', event.type);

      // Handle verification session events
      if (event.type === 'identity.verification_session.verified') {
        console.log('[Stripe Provider] Processing verified session...');
        const session = event.data.object as Stripe.Identity.VerificationSession;

        return await this.processVerifiedSession(session);
      } else if (event.type === 'identity.verification_session.requires_input') {
        console.log('[Stripe Provider] Verification requires additional input:', event.data.object.id);
        return null;
      } else if (event.type === 'identity.verification_session.canceled') {
        console.log('[Stripe Provider] Verification session canceled:', event.data.object.id);
        return null;
      }

      console.log('[Stripe Provider] Ignoring webhook event type:', event.type);
      return null;
    } catch (error) {
      console.error('[Stripe Provider] ❌ Failed to process webhook:', error);
      if (error instanceof Error) {
        console.error('[Stripe Provider] Error message:', error.message);
      }
      return null;
    }
  }

  async cancelVerification(providerVerificationId: string): Promise<boolean> {
    this.ensureInitialized();

    try {
      await this.stripe!.identity.verificationSessions.cancel(providerVerificationId);
      return true;
    } catch (error) {
      console.error('Failed to cancel Stripe verification:', error);
      return false;
    }
  }

  async getEstimatedCost(level: string): Promise<number> {
    // Stripe has flat pricing - $1.50 for all verifications
    return 1.50;
  }

  async healthCheck(): Promise<boolean> {
    try {
      if (!this.stripe) return false;

      // Test API connection by listing verification sessions (limit 1)
      await this.stripe.identity.verificationSessions.list({ limit: 1 });
      return true;
    } catch (error) {
      console.error('Stripe health check failed:', error);
      return false;
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  private ensureInitialized(): void {
    if (!this.stripe) {
      throw new Error('Stripe provider not initialized. Call initialize() first.');
    }
  }

  private getAllowedDocumentTypes(level: VerificationLevel): Stripe.Identity.VerificationSessionCreateParams.Options.Document.AllowedType[] {
    // Stripe supports: driving_license, passport, id_card
    return ['driving_license', 'passport', 'id_card'];
  }

  private async processVerifiedSession(session: Stripe.Identity.VerificationSession): Promise<VerificationResult> {
    // Retrieve the verification report
    const report = session.last_verification_report
      ? await this.stripe!.identity.verificationReports.retrieve(
          session.last_verification_report as string
        )
      : null;

    if (!report) {
      throw new Error('No verification report available');
    }

    const checks = report.document?.status === 'verified' &&
                   (session.options?.document?.require_matching_selfie
                     ? report.selfie?.status === 'verified'
                     : true);

    return {
      success: checks || false,
      providerVerificationId: session.id,
      status: checks ? 'APPROVED' : 'REJECTED',
      verificationLevel: (session.metadata?.level as VerificationLevel) || 'BASIC',
      results: {
        identityVerified: report.document?.status === 'verified',
        documentAuthentic: report.document?.status === 'verified',
        biometricMatch: report.selfie?.status === 'verified',
        amlClear: undefined, // Stripe doesn't do AML
        addressVerified: undefined,
        riskScore: undefined,
        jurisdiction: undefined,
      },
      metadata: {
        provider: this.name,
        providerCost: 1.50,
        processingTime: 0,
        completedAt: new Date(),
      },
    };
  }

  private mapStripeStatus(status: string): VerificationStatus {
    const statusMap: Record<string, VerificationStatus> = {
      'requires_input': 'PENDING',
      'processing': 'PROCESSING',
      'verified': 'APPROVED',
      'canceled': 'REJECTED',
    };

    return statusMap[status] || 'PENDING';
  }

  private calculateProgress(status: string): number {
    const progressMap: Record<string, number> = {
      'requires_input': 10,
      'processing': 50,
      'verified': 100,
      'canceled': 0,
    };

    return progressMap[status] || 0;
  }

  private getStatusMessage(status: string): string {
    const messageMap: Record<string, string> = {
      'requires_input': 'Waiting for user to complete verification',
      'processing': 'Verifying documents',
      'verified': 'Verification complete',
      'canceled': 'Verification canceled',
    };

    return messageMap[status] || 'Unknown status';
  }
}
