/**
 * Civic KYC Provider
 *
 * Implementation of KYC verification using Civic's identity platform.
 * Civic is Solana-native and focused on crypto users, making it ideal
 * for our initial target market.
 *
 * Features:
 * - Government ID verification
 * - Biometric face matching
 * - AML/sanctions screening
 * - Address verification (Enhanced tier)
 *
 * Cost Structure (negotiate these rates):
 * - Basic verification: ~$1.50-$2.00
 * - Enhanced verification: ~$4.00-$5.00
 * - Institutional verification: ~$10.00-$15.00
 *
 * Documentation: https://docs.civic.com/
 */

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
  VerificationError,
} from '@/lib/types/kyc.types';
import { VerificationLevel, VerificationStatus } from '@prisma/client';
import crypto from 'crypto';

interface CivicConfig {
  apiKey: string;
  secretKey: string;
  webhookSecret?: string;
  baseUrl?: string;
  timeout?: number;
}

export class CivicKYCProvider extends KYCProvider {
  readonly name = 'civic';

  readonly capabilities: ProviderCapabilities = {
    supportsBasicVerification: true,
    supportsEnhancedVerification: true,
    supportsInstitutionalVerification: true,
    supportsBiometric: true,
    supportsAML: true,
    supportsAddressVerification: true,
    supportsWebhooks: true,
    supportedDocumentTypes: [
      DocumentType.GOVERNMENT_ID,
      DocumentType.PASSPORT,
      DocumentType.DRIVERS_LICENSE,
      DocumentType.NATIONAL_ID,
      DocumentType.SELFIE,
      DocumentType.PROOF_OF_ADDRESS,
    ],
    supportedCountries: [
      'US', 'CA', 'GB', 'AU', 'DE', 'FR', 'IT', 'ES', 'NL', 'SE',
      // Add more as needed
    ],
    averageProcessingTime: 15, // minutes
    costPerVerification: {
      basic: 1.75, // Negotiate these rates with Civic
      enhanced: 4.50,
      institutional: 12.00,
    },
  };

  private config?: CivicConfig;
  private baseUrl: string = 'https://api.civic.com/partner';

  async initialize(config: CivicConfig): Promise<void> {
    this.config = config;

    if (!config.apiKey || !config.secretKey) {
      throw new Error('Civic API key and secret key are required');
    }

    if (config.baseUrl) {
      this.baseUrl = config.baseUrl;
    }

    // Test connection
    const isHealthy = await this.healthCheck();
    if (!isHealthy) {
      throw new Error('Civic API is not accessible');
    }

    console.log('✅ Civic KYC Provider initialized');
  }

  async verifyIdentity(request: VerificationRequest): Promise<VerificationResult> {
    this.ensureInitialized();

    const startTime = Date.now();

    try {
      // Prepare Civic API request
      const civicRequest = this.prepareCivicRequest(request);

      // Call Civic verification API
      const response = await this.callCivicAPI('/verify', 'POST', civicRequest);

      // Parse and standardize response
      const result = this.parseCivicResponse(response, request.level);

      // Calculate processing time
      result.metadata.processingTime = Date.now() - startTime;

      // Add provider cost based on tier
      result.metadata.providerCost = this.getProviderCost(request.level);

      console.log(`✅ Civic verification completed for ${request.userId}`, {
        status: result.status,
        cost: result.metadata.providerCost,
        time: result.metadata.processingTime,
      });

      return result;
    } catch (error) {
      console.error('Civic verification failed:', error);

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
          providerCost: this.getProviderCost(request.level),
          processingTime: Date.now() - startTime,
          completedAt: new Date(),
        },
        error: this.parseError(error),
      };
    }
  }

  async checkAML(request: AMLRequest): Promise<AMLResult> {
    this.ensureInitialized();

    try {
      const response = await this.callCivicAPI('/aml-check', 'POST', {
        firstName: request.firstName,
        lastName: request.lastName,
        dateOfBirth: request.dateOfBirth,
        nationality: request.nationality,
        country: request.addressCountry,
      });

      return this.parseAMLResponse(response);
    } catch (error) {
      console.error('Civic AML check failed:', error);

      // Default to failed/high risk on error
      return {
        clear: false,
        riskScore: 100,
        sanctionsMatch: false,
        pepMatch: false,
        adverseMediaMatch: false,
        details: [],
      };
    }
  }

  async verifyBiometric(request: BiometricRequest): Promise<BiometricResult> {
    this.ensureInitialized();

    try {
      const response = await this.callCivicAPI('/biometric-match', 'POST', {
        selfie: request.selfieData,
        idPhoto: request.idPhotoData,
        livenessCheck: request.livenessCheck || false,
      });

      return {
        match: response.match || false,
        matchScore: response.matchScore || 0,
        livenessDetected: response.livenessDetected,
        faceDetected: response.faceDetected || false,
        qualityScore: response.qualityScore || 0,
      };
    } catch (error) {
      console.error('Civic biometric verification failed:', error);

      return {
        match: false,
        matchScore: 0,
        faceDetected: false,
        qualityScore: 0,
      };
    }
  }

  async getVerificationStatus(
    providerVerificationId: string
  ): Promise<VerificationStatusResponse> {
    this.ensureInitialized();

    try {
      const response = await this.callCivicAPI(
        `/verify/${providerVerificationId}/status`,
        'GET'
      );

      return {
        verificationId: providerVerificationId,
        status: this.mapCivicStatus(response.status),
        progress: response.progress || 0,
        estimatedCompletion: response.estimatedCompletion
          ? new Date(response.estimatedCompletion)
          : undefined,
        currentStep: response.currentStep,
      };
    } catch (error) {
      console.error('Failed to get Civic verification status:', error);
      throw error;
    }
  }

  async handleWebhook(rawBody: string, signature: string): Promise<VerificationResult | null> {
    this.ensureInitialized();

    // Parse the raw body
    const payload = JSON.parse(rawBody);

    // Verify webhook signature
    if (!this.verifyWebhookSignature(payload, signature)) {
      console.error('[Civic Provider] Invalid webhook signature');
      return null;
    }

    try {
      // Parse webhook payload
      const event = payload.event;
      console.log('[Civic Provider] Processing webhook event:', event);

      if (event !== 'verification.completed' && event !== 'verification.failed') {
        // Not a completion event, ignore
        return null;
      }

      // Extract verification data
      const verificationData = payload.data;

      return {
        success: event === 'verification.completed',
        providerVerificationId: verificationData.id,
        status: this.mapCivicStatus(verificationData.status),
        verificationLevel: this.mapCivicLevel(verificationData.level),
        results: {
          identityVerified: verificationData.identityVerified || false,
          documentAuthentic: verificationData.documentAuthentic || false,
          biometricMatch: verificationData.biometricMatch,
          amlClear: verificationData.amlClear,
          addressVerified: verificationData.addressVerified,
          riskScore: verificationData.riskScore,
          jurisdiction: verificationData.jurisdiction,
        },
        metadata: {
          provider: this.name,
          providerCost: this.getProviderCost(this.mapCivicLevel(verificationData.level)),
          processingTime: verificationData.processingTime || 0,
          completedAt: new Date(verificationData.completedAt),
        },
      };
    } catch (error) {
      console.error('Failed to parse Civic webhook:', error);
      return null;
    }
  }

  async cancelVerification(providerVerificationId: string): Promise<boolean> {
    this.ensureInitialized();

    try {
      await this.callCivicAPI(`/verify/${providerVerificationId}/cancel`, 'POST');
      return true;
    } catch (error) {
      console.error('Failed to cancel Civic verification:', error);
      return false;
    }
  }

  async getEstimatedCost(level: string): Promise<number> {
    const levelMap: Record<string, keyof typeof this.capabilities.costPerVerification> = {
      BASIC: 'basic',
      ENHANCED: 'enhanced',
      INSTITUTIONAL: 'institutional',
    };

    const key = levelMap[level] || 'basic';
    return this.capabilities.costPerVerification[key];
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.callCivicAPI('/health', 'GET');
      return true;
    } catch (error) {
      console.error('Civic health check failed:', error);
      return false;
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  private ensureInitialized(): void {
    if (!this.config) {
      throw new Error('Civic provider not initialized. Call initialize() first.');
    }
  }

  private async callCivicAPI(
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    body?: any
  ): Promise<any> {
    if (!this.config) throw new Error('Civic provider not initialized');

    const url = `${this.baseUrl}${endpoint}`;
    const timestamp = Date.now().toString();

    // Create signature for authentication
    const signature = this.createRequestSignature(method, endpoint, timestamp, body);

    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.config.apiKey}`,
      'X-Civic-Timestamp': timestamp,
      'X-Civic-Signature': signature,
      'Content-Type': 'application/json',
    };

    const options: RequestInit = {
      method,
      headers,
    };

    if (body && (method === 'POST' || method === 'PUT')) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(`Civic API error: ${error.message || response.statusText}`);
    }

    return response.json();
  }

  private createRequestSignature(
    method: string,
    endpoint: string,
    timestamp: string,
    body?: any
  ): string {
    if (!this.config) throw new Error('Civic provider not initialized');

    const payload = `${method}:${endpoint}:${timestamp}:${body ? JSON.stringify(body) : ''}`;

    return crypto
      .createHmac('sha256', this.config.secretKey)
      .update(payload)
      .digest('hex');
  }

  private verifyWebhookSignature(payload: any, signature: string): boolean {
    if (!this.config?.webhookSecret) return false;

    const expectedSignature = crypto
      .createHmac('sha256', this.config.webhookSecret)
      .update(JSON.stringify(payload))
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  private prepareCivicRequest(request: VerificationRequest): any {
    // Convert our standard format to Civic's API format
    return {
      userId: request.userId,
      verificationId: request.verificationId,
      level: request.level,
      documents: request.documents.map(doc => ({
        type: doc.type,
        data: doc.data,
        filename: doc.metadata.filename,
      })),
      personalInfo: request.personalInfo,
      options: {
        amlCheck: request.options?.amlCheck !== false, // Default true
        biometricCheck: request.level !== 'BASIC', // Enhanced+ only
        addressVerification: request.level === 'ENHANCED' || request.level === 'INSTITUTIONAL',
      },
    };
  }

  private parseCivicResponse(response: any, level: VerificationLevel): VerificationResult {
    return {
      success: response.success || false,
      providerVerificationId: response.id || '',
      status: this.mapCivicStatus(response.status),
      verificationLevel: level,
      results: {
        identityVerified: response.identityVerified || false,
        documentAuthentic: response.documentAuthentic || false,
        biometricMatch: response.biometricMatch,
        amlClear: response.amlClear,
        addressVerified: response.addressVerified,
        riskScore: response.riskScore,
        jurisdiction: response.jurisdiction,
      },
      metadata: {
        provider: this.name,
        providerCost: 0, // Will be set by caller
        processingTime: 0, // Will be set by caller
        completedAt: new Date(),
        expiresAt: response.expiresAt ? new Date(response.expiresAt) : undefined,
      },
    };
  }

  private parseAMLResponse(response: any): AMLResult {
    return {
      clear: response.clear || false,
      riskScore: response.riskScore || 0,
      sanctionsMatch: response.sanctionsMatch || false,
      pepMatch: response.pepMatch || false,
      adverseMediaMatch: response.adverseMediaMatch || false,
      details: (response.details || []).map((detail: any) => ({
        type: detail.type,
        name: detail.name,
        matchScore: detail.matchScore,
        source: detail.source,
      })),
    };
  }

  private mapCivicStatus(civicStatus: string): VerificationStatus {
    const statusMap: Record<string, VerificationStatus> = {
      'pending': 'PENDING',
      'in_progress': 'PROCESSING',
      'submitted': 'PROCESSING',
      'under_review': 'PROCESSING',
      'processing': 'PROCESSING',
      'approved': 'APPROVED',
      'completed': 'APPROVED',
      'rejected': 'REJECTED',
      'failed': 'REJECTED',
      'expired': 'EXPIRED',
    };

    return statusMap[civicStatus.toLowerCase()] || 'PENDING';
  }

  private mapCivicLevel(civicLevel: string): VerificationLevel {
    const levelMap: Record<string, VerificationLevel> = {
      'basic': 'BASIC',
      'enhanced': 'ENHANCED',
      'institutional': 'INSTITUTIONAL',
    };

    return levelMap[civicLevel.toLowerCase()] || 'BASIC';
  }

  private getProviderCost(level: VerificationLevel): number {
    const costs = {
      BASIC: this.capabilities.costPerVerification.basic,
      ENHANCED: this.capabilities.costPerVerification.enhanced,
      INSTITUTIONAL: this.capabilities.costPerVerification.institutional,
    };

    return costs[level] || costs.BASIC;
  }

  private parseError(error: any): VerificationError {
    return {
      code: error.code || 'UNKNOWN_ERROR',
      message: error.message || 'An unknown error occurred',
      details: error,
      retryable: error.retryable || false,
    };
  }
}
