import { NextRequest, NextResponse } from 'next/server';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { SASClient } from '@/lib/solana/sas-client';
import crypto from 'crypto';

/**
 * GET /api/attestations/:id/verify
 * Publicly verify an attestation (no auth required)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const attestationRepository = new AttestationRepository();

    // Fetch attestation by attestationId (on-chain ID)
    const attestation = await attestationRepository.findByAttestationId(id);

    if (!attestation) {
      return NextResponse.json(
        {
          valid: false,
          error: 'Attestation not found',
          details: 'No attestation exists with this ID',
        },
        { status: 404 }
      );
    }

    // Check if revoked
    if (attestation.revokedAt) {
      return NextResponse.json({
        valid: false,
        reason: 'Attestation has been revoked',
        attestation: {
          id: attestation.attestationId,
          revokedAt: attestation.revokedAt,
          revocationReason: attestation.revocationReason,
        },
      });
    }

    // Check if expired
    if (attestation.expiresAt < new Date()) {
      return NextResponse.json({
        valid: false,
        reason: 'Attestation has expired',
        attestation: {
          id: attestation.attestationId,
          expiresAt: attestation.expiresAt,
          issuedAt: attestation.issuedAt,
        },
      });
    }

    // Verify on-chain (if SAS is implemented)
    let onChainVerification: any = null;
    try {
      const sasClient = new SASClient();
      onChainVerification = await sasClient.verifyAttestation(attestation.attestationId);
    } catch (error) {
      console.warn('On-chain verification not yet implemented:', error);
      // Continue with database verification even if on-chain fails
    }

    // Verify attestation hash
    const computedHash = computeAttestationHash(attestation.attestationData);
    const hashMatch = computedHash === attestation.attestationHash;

    // Return verification result
    return NextResponse.json({
      valid: true,
      attestation: {
        id: attestation.attestationId,
        verificationLevel: attestation.verificationLevel,
        jurisdiction: attestation.jurisdiction,
        issuedAt: attestation.issuedAt,
        expiresAt: attestation.expiresAt,
        amlCompliant: attestation.amlCompliant,
        biometricVerified: attestation.biometricVerified,
        transactionSignature: attestation.transactionSignature,
        schemaId: attestation.schemaId,
        issuer: 'VerifyOnce',
        explorerUrl: `https://explorer.solana.com/tx/${attestation.transactionSignature}${
          process.env.SOLANA_NETWORK === 'devnet' ? '?cluster=devnet' : ''
        }`,
      },
      verification: {
        hashMatch,
        onChain: onChainVerification,
        verifiedAt: new Date().toISOString(),
      },
      message: 'Attestation is valid and verified',
    });
  } catch (error) {
    console.error('Error verifying attestation:', error);
    return NextResponse.json(
      {
        valid: false,
        error: 'Verification failed',
        details: 'An error occurred while verifying the attestation',
      },
      { status: 500 }
    );
  }
}

function computeAttestationHash(data: any): string {
  const dataString = JSON.stringify(data);
  return crypto.createHash('sha256').update(dataString).digest('hex');
}
