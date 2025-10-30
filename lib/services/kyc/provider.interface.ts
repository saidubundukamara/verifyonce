/**
 * KYC Provider Interface
 *
 * Abstract interface that all KYC providers must implement.
 * This allows us to easily swap providers or add new ones without
 * changing business logic.
 *
 * Current implementations:
 * - CivicKYCProvider (Phase 3)
 *
 * Future implementations:
 * - SumSubKYCProvider (when volume justifies)
 * - OnfidoKYCProvider (for specific markets)
 */

import {
  VerificationRequest,
  VerificationResult,
  AMLRequest,
  AMLResult,
  BiometricRequest,
  BiometricResult,
  VerificationStatusResponse,
  ProviderCapabilities,
} from '@/lib/types/kyc.types';

export abstract class KYCProvider {
  /**
   * Provider name (e.g., 'civic', 'sumsub', 'onfido')
   */
  abstract readonly name: string;

  /**
   * Provider capabilities
   */
  abstract readonly capabilities: ProviderCapabilities;

  /**
   * Initialize the provider with configuration
   */
  abstract initialize(config: any): Promise<void>;

  /**
   * Verify user identity
   *
   * Main verification method that handles the complete KYC process:
   * - Document verification
   * - Biometric matching (if applicable)
   * - AML screening (if applicable)
   * - Address verification (if applicable)
   *
   * @param request - Verification request with documents and user info
   * @returns Verification result with all checks completed
   */
  abstract verifyIdentity(
    request: VerificationRequest
  ): Promise<VerificationResult>;

  /**
   * Check AML (Anti-Money Laundering) status
   *
   * Screens user against:
   * - Sanctions lists (OFAC, UN, EU, etc.)
   * - PEP (Politically Exposed Persons) databases
   * - Adverse media
   *
   * @param request - User information for AML check
   * @returns AML screening results
   */
  abstract checkAML(request: AMLRequest): Promise<AMLResult>;

  /**
   * Verify biometric match
   *
   * Compares selfie photo with ID photo to confirm identity.
   * May include liveness detection to prevent spoofing.
   *
   * @param request - Selfie and ID photo data
   * @returns Biometric verification result
   */
  abstract verifyBiometric(
    request: BiometricRequest
  ): Promise<BiometricResult>;

  /**
   * Get verification status
   *
   * Check the current status of an ongoing verification.
   * Useful for async verifications that take time to complete.
   *
   * @param providerVerificationId - Provider's verification ID
   * @returns Current verification status
   */
  abstract getVerificationStatus(
    providerVerificationId: string
  ): Promise<VerificationStatusResponse>;

  /**
   * Handle webhook callback
   *
   * Process webhook notifications from the provider.
   * Most providers send async updates when verification completes.
   *
   * @param rawBody - Raw webhook body string (for signature verification)
   * @param signature - Webhook signature for verification
   * @returns Parsed verification result
   */
  abstract handleWebhook(
    rawBody: string,
    signature: string
  ): Promise<VerificationResult | null>;

  /**
   * Cancel ongoing verification
   *
   * Cancel a verification that's in progress.
   * Useful if user abandons the process or requests cancellation.
   *
   * @param providerVerificationId - Provider's verification ID
   * @returns Success status
   */
  abstract cancelVerification(
    providerVerificationId: string
  ): Promise<boolean>;

  /**
   * Get provider cost estimate
   *
   * Get the estimated cost for a verification based on level.
   * Used for margin analysis and pricing decisions.
   *
   * @param level - Verification level
   * @returns Estimated cost in USD
   */
  abstract getEstimatedCost(level: string): Promise<number>;

  /**
   * Health check
   *
   * Check if the provider API is accessible and functioning.
   * Used for monitoring and failover decisions.
   *
   * @returns True if provider is healthy
   */
  abstract healthCheck(): Promise<boolean>;
}

/**
 * Provider Factory
 *
 * Creates instances of KYC providers based on configuration.
 * Allows runtime selection of provider based on volume, cost, or features.
 */
export class KYCProviderFactory {
  private static providers: Map<string, KYCProvider> = new Map();

  /**
   * Register a provider
   */
  static registerProvider(name: string, provider: KYCProvider): void {
    this.providers.set(name.toLowerCase(), provider);
  }

  /**
   * Get provider by name
   */
  static getProvider(name: string): KYCProvider {
    const provider = this.providers.get(name.toLowerCase());
    if (!provider) {
      throw new Error(`KYC provider '${name}' not found. Did you register it?`);
    }
    return provider;
  }

  /**
   * Get default provider
   *
   * Returns the configured default provider.
   * Currently: Civic
   * Future: Could be based on user segment, geography, or cost optimization
   */
  static getDefaultProvider(): KYCProvider {
    const defaultProviderName = process.env.DEFAULT_KYC_PROVIDER || 'civic';
    return this.getProvider(defaultProviderName);
  }

  /**
   * Get all registered providers
   */
  static getAllProviders(): KYCProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Select best provider for request
   *
   * Future enhancement: Select provider based on:
   * - User geography (some providers better in certain regions)
   * - Cost optimization (cheapest provider for tier)
   * - Feature requirements (biometric, AML, etc.)
   * - Provider health/availability
   *
   * For now: Returns default provider (Civic)
   */
  static selectProviderForRequest(request: VerificationRequest): KYCProvider {
    // TODO: Implement intelligent provider selection
    // For Phase 3, we only have Civic, so always return it
    return this.getDefaultProvider();
  }
}
