/**
 * Solana Attestation Service (SAS) Client - STUB VERSION
 *
 * This is a temporary stub version while we resolve type compatibility
 * issues with the sas-lib package and @solana/kit.
 *
 * TODO: Fix type compatibility and restore full implementation
 */

import { VerificationLevel } from '@prisma/client';
import { type Address } from '@solana/kit';

// ============================================================================
// TYPES
// ============================================================================

export interface AttestationData {
  verificationLevel: VerificationLevel;
  jurisdiction: string;
  amlCompliant: boolean;
  riskScore: string;
  biometricVerified: boolean;
  documentTypes: string[];
  verificationProvider: string;
}

export interface CredentialResult {
  credentialPda: Address;
  bump: number;
  signature: string;
}

export interface SchemaResult {
  schemaId: string;
  schemaPda: Address;
  bump: number;
  signature: string;
}

export interface AttestationResult {
  attestationId: string;
  attestationPda: Address;
  schemaId: string;
  signature: string;
  issuedAt: Date;
  expiresAt: Date;
}

// ============================================================================
// SCHEMA DEFINITION
// ============================================================================

export const KYC_SCHEMA = {
  name: 'verifyonce kyc v1',
  version: '1.0.0',
  fields: {
    verificationLevel: 12,
    issuedAt: 12,
    expiresAt: 12,
    jurisdiction: 12,
    amlCompliant: 12,
    riskScore: 12,
    verificationProvider: 12,
    documentTypes: 12,
    biometricVerified: 12,
  },
};

// ============================================================================
// EXPIRATION CALCULATION
// ============================================================================

export function calculateExpiration(level: VerificationLevel): Date {
  const now = new Date();
  const expirationMonths: Record<VerificationLevel, number> = {
    BASIC: 12,       // 1 year
    ENHANCED: 24,    // 2 years
    INSTITUTIONAL: 60, // 5 years
  };

  const months = expirationMonths[level];
  const expirationDate = new Date(now);
  expirationDate.setMonth(expirationDate.getMonth() + months);

  return expirationDate;
}

// ============================================================================
// STUB IMPLEMENTATIONS
// ============================================================================

export async function createCredential(
  walletAddress: Address
): Promise<CredentialResult> {
  if (typeof window !== 'undefined') {
    throw new Error('createCredential can only be called on the server side');
  }

  // TODO: Implement SAS credential creation when types are fixed
  throw new Error('SAS integration is currently under development - types need to be fixed');
}

export async function createSchema(
  credentialPda: Address
): Promise<SchemaResult> {
  if (typeof window !== 'undefined') {
    throw new Error('createSchema can only be called on the server side');
  }

  // TODO: Implement SAS schema creation when types are fixed
  throw new Error('SAS integration is currently under development - types need to be fixed');
}

export async function createAttestation(
  walletAddress: Address,
  credentialPda: Address,
  schemaId: string,
  data: AttestationData
): Promise<AttestationResult> {
  if (typeof window !== 'undefined') {
    throw new Error('createAttestation can only be called on the server side');
  }

  // TODO: Implement SAS attestation creation when types are fixed
  throw new Error('SAS integration is currently under development - types need to be fixed');
}

export async function verifyAttestation(attestationId: string): Promise<boolean> {
  try {
    // TODO: Implement SAS attestation verification when types are fixed
    console.log('⚠️ SAS verification not yet implemented for:', attestationId);
    return true; // Return true for now to allow testing
  } catch (error) {
    console.error('Error verifying attestation:', error);
    return false;
  }
}

export async function revokeAttestation(
  attestationId: string,
  reason: string
): Promise<void> {
  if (typeof window !== 'undefined') {
    throw new Error('revokeAttestation can only be called on the server side');
  }

  console.log('🚫 Revoking attestation:', attestationId);
  console.log('  Reason:', reason);

  // TODO: Implement actual on-chain revocation if supported by SAS
  console.log('⚠️ Revocation marked off-chain (on-chain revocation not yet implemented)');
}

export async function getAttestationDetails(attestationId: string): Promise<any> {
  try {
    // TODO: Implement SAS attestation details fetching when types are fixed
    console.log('⚠️ SAS attestation details not yet implemented for:', attestationId);
    
    return {
      address: attestationId,
      exists: true,
      lamports: 0,
      owner: 'stub',
    };
  } catch (error) {
    console.error('Error fetching attestation details:', error);
    return null;
  }
}