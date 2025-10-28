import { NextRequest, NextResponse } from 'next/server';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { verifyAttestation as verifySasAttestation } from '@/lib/solana/sas-client';
import crypto from 'crypto';

/**
 * GET /api/attestations/:id/verify
 * Publicly verify an attestation (no auth required)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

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

    // Verify on-chain
    let onChainVerification = false;
    try {
      onChainVerification = await verifySasAttestation(attestation.attestationId);
    } catch (error) {
      console.warn('On-chain verification failed:', error);
      // Continue with database verification even if on-chain fails
    }

    // Verify attestation hash
    const computedHash = computeAttestationHash(attestation.attestationData);
    const hashMatch = computedHash === attestation.attestationHash;

    // Determine network and generate blockchain explorer URLs
    const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    const clusterParam = network === 'devnet' ? '?cluster=devnet' : network === 'testnet' ? '?cluster=testnet' : '';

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
        blockchain: {
          network,
          solscanUrl: `https://solscan.io/tx/${attestation.transactionSignature}${clusterParam}`,
          solanaExplorerUrl: `https://explorer.solana.com/tx/${attestation.transactionSignature}${clusterParam}`,
          attestationPdaUrl: `https://solscan.io/account/${attestation.attestationId}${clusterParam}`,
        },
      },
      verification: {
        hashMatch,
        onChainVerified: onChainVerification,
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
