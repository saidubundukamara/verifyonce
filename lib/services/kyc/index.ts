/**
 * KYC Services Export
 *
 * Centralized export of all KYC-related services and providers.
 */

export { KYCProvider, KYCProviderFactory } from './provider.interface';
export { CivicKYCProvider } from './civic.provider';
export { KYCService } from './kyc.service';

// Re-export types for convenience
export type {
  VerificationRequest,
  VerificationResult,
  AMLRequest,
  AMLResult,
  BiometricRequest,
  BiometricResult,
  VerificationStatusResponse,
  ProviderCapabilities,
  DocumentType,
  VerificationCost,
} from '@/lib/types/kyc.types';
