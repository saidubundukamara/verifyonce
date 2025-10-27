/**
 * KYC Types and Interfaces
 *
 * Shared types for KYC verification across all providers.
 * Provider-agnostic definitions ensure we can swap providers without
 * changing business logic.
 */

import { VerificationLevel, VerificationStatus } from '@prisma/client';

/**
 * Document Types
 */
export enum DocumentType {
  GOVERNMENT_ID = 'GOVERNMENT_ID',
  PASSPORT = 'PASSPORT',
  DRIVERS_LICENSE = 'DRIVERS_LICENSE',
  NATIONAL_ID = 'NATIONAL_ID',
  SELFIE = 'SELFIE',
  PROOF_OF_ADDRESS = 'PROOF_OF_ADDRESS',
}

/**
 * Verification Request
 * Data sent to KYC provider for verification
 */
export interface VerificationRequest {
  userId: string;
  verificationId: string;
  level: VerificationLevel;
  documents: VerificationDocument[];
  personalInfo: PersonalInfo;
  options?: VerificationOptions;
}

export interface VerificationDocument {
  type: DocumentType;
  data: Buffer | string; // Encrypted document data
  metadata: DocumentMetadata;
}

export interface DocumentMetadata {
  filename: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
}

export interface PersonalInfo {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  nationality?: string;
  address?: Address;
}

export interface Address {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country: string;
}

export interface VerificationOptions {
  amlCheck?: boolean;
  biometricCheck?: boolean;
  addressVerification?: boolean;
  expedited?: boolean;
}

/**
 * Verification Result
 * Standardized response from KYC provider
 */
export interface VerificationResult {
  success: boolean;
  providerVerificationId: string;
  status: VerificationStatus;
  verificationLevel: VerificationLevel;
  results: VerificationChecks;
  metadata: VerificationMetadata;
  error?: VerificationError;
}

export interface VerificationChecks {
  identityVerified: boolean;
  documentAuthentic: boolean;
  biometricMatch?: boolean;
  amlClear?: boolean;
  addressVerified?: boolean;
  riskScore?: number; // 0-100, lower is better
  jurisdiction?: string;
}

export interface VerificationMetadata {
  provider: string; // 'civic', 'sumsub', 'onfido'
  providerCost: number; // Actual cost charged by provider
  processingTime: number; // Milliseconds
  completedAt: Date;
  expiresAt?: Date;
}

export interface VerificationError {
  code: string;
  message: string;
  details?: any;
  retryable: boolean;
}

/**
 * AML Check Request & Result
 */
export interface AMLRequest {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  nationality: string;
  addressCountry: string;
}

export interface AMLResult {
  clear: boolean;
  riskScore: number; // 0-100
  sanctionsMatch: boolean;
  pepMatch: boolean; // Politically Exposed Person
  adverseMediaMatch: boolean;
  details: AMLCheckDetails[];
}

export interface AMLCheckDetails {
  type: 'SANCTION' | 'PEP' | 'ADVERSE_MEDIA';
  name: string;
  matchScore: number; // 0-100
  source: string;
}

/**
 * Biometric Verification
 */
export interface BiometricRequest {
  selfieData: Buffer | string;
  idPhotoData: Buffer | string;
  livenessCheck?: boolean;
}

export interface BiometricResult {
  match: boolean;
  matchScore: number; // 0-100
  livenessDetected?: boolean;
  faceDetected: boolean;
  qualityScore: number; // 0-100
}

/**
 * Verification Status Check
 */
export interface VerificationStatusResponse {
  verificationId: string;
  status: VerificationStatus;
  progress: number; // 0-100
  estimatedCompletion?: Date;
  currentStep?: string;
}

/**
 * Provider Configuration
 */
export interface KYCProviderConfig {
  name: string;
  apiKey: string;
  secretKey?: string;
  webhookSecret?: string;
  baseUrl?: string;
  timeout?: number;
  retryAttempts?: number;
}

/**
 * Cost Tracking
 */
export interface VerificationCost {
  verificationId: string;
  provider: string;
  tier: VerificationLevel;
  providerCost: number; // What provider charged us
  revenue: number; // What we charged user
  margin: number; // revenue - providerCost
  marginPercentage: number; // (margin / revenue) * 100
  timestamp: Date;
}

/**
 * Provider Capabilities
 * Define what each provider supports
 */
export interface ProviderCapabilities {
  supportsBasicVerification: boolean;
  supportsEnhancedVerification: boolean;
  supportsInstitutionalVerification: boolean;
  supportsBiometric: boolean;
  supportsAML: boolean;
  supportsAddressVerification: boolean;
  supportsWebhooks: boolean;
  supportedDocumentTypes: DocumentType[];
  supportedCountries: string[];
  averageProcessingTime: number; // minutes
  costPerVerification: {
    basic: number;
    enhanced: number;
    institutional: number;
  };
}
