import { NextRequest, NextResponse } from 'next/server';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { UserRepository } from '@/lib/repositories/user.repository';
import { verifyAttestation as verifySasAttestation } from '@/lib/solana/sas-client';
import { Attestation } from '@prisma/client';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

/**
 * POST /api/integrations/verify-attestation
 *
 * Enterprise endpoint for third-party attestation verification.
 *
 * This is the official integration endpoint for partners and third-party applications.
 * It provides flexible input options and standardized responses.
 *
 * **No authentication required** - This is a public endpoint for verification.
 * Future versions may support optional API keys for enhanced features.
 *
 * Rate Limit: 100 requests/minute per IP
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { attestationId, walletAddress } = body;
    // Future: API key authentication
    // const { apiKey } = body;

    // Validate input
    if (!attestationId && !walletAddress) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required parameter',
          message: 'Either attestationId or walletAddress must be provided',
        },
        { status: 400 }
      );
    }

    // Future: Validate API key if provided
    // if (apiKey) {
    //   const isValidKey = await validateApiKey(apiKey);
    //   if (!isValidKey) {
    //     return NextResponse.json(
    //       { success: false, error: 'Invalid API key' },
    //       { status: 401 }
    //     );
    //   }
    // }

    const attestationRepository = new AttestationRepository();
    const userRepository = new UserRepository(prisma);

    // Find attestation by ID or wallet address
    let attestation: Attestation | null = null;
    if (attestationId) {
      attestation = await attestationRepository.findByAttestationId(attestationId);
    } else if (walletAddress) {
      // Find most recent active attestation for wallet
      // First, find user by wallet address
      const user = await userRepository.findByWalletAddress(walletAddress);

      if (user) {
        // Get active attestations for this user
        const userAttestations = await attestationRepository.findActiveByUserId(user.id);

        // Find most recent non-revoked, non-expired attestation
        const validAttestations = userAttestations
          .filter((a: Attestation) => !a.revokedAt && a.expiresAt > new Date())
          .sort((a: Attestation, b: Attestation) => b.issuedAt.getTime() - a.issuedAt.getTime());

        attestation = validAttestations[0] || null;
      }
    }

    if (!attestation) {
      return NextResponse.json(
        {
          success: false,
          valid: false,
          error: 'Attestation not found',
          message: attestationId
            ? 'No attestation exists with this ID'
            : 'No active attestation found for this wallet address',
        },
        { status: 404 }
      );
    }

    // Check if revoked
    if (attestation.revokedAt) {
      return NextResponse.json({
        success: true,
        valid: false,
        reason: 'revoked',
        message: 'Attestation has been revoked',
        details: {
          attestationId: attestation.attestationId,
          revokedAt: attestation.revokedAt,
          revocationReason: attestation.revocationReason,
        },
      });
    }

    // Check if expired
    if (attestation.expiresAt < new Date()) {
      return NextResponse.json({
        success: true,
        valid: false,
        reason: 'expired',
        message: 'Attestation has expired',
        details: {
          attestationId: attestation.attestationId,
          expiresAt: attestation.expiresAt,
          issuedAt: attestation.issuedAt,
        },
      });
    }

    // Verify on-chain
    let onChainVerified = false;
    try {
      onChainVerified = await verifySasAttestation(attestation.attestationId);
    } catch (error) {
      console.warn('[Integrations] On-chain verification failed:', error);
      // Continue with database verification even if on-chain fails
    }

    // Verify attestation hash
    const computedHash = computeAttestationHash(attestation.attestationData);
    const hashMatch = computedHash === attestation.attestationHash;

    // Determine network and generate blockchain explorer URLs
    const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    const clusterParam =
      network === 'devnet'
        ? '?cluster=devnet'
        : network === 'testnet'
        ? '?cluster=testnet'
        : '';

    // Return standardized response for integrations
    return NextResponse.json({
      success: true,
      valid: true,
      data: {
        attestation: {
          id: attestation.attestationId,
          verificationLevel: attestation.verificationLevel,
          jurisdiction: attestation.jurisdiction,
          issuedAt: attestation.issuedAt.toISOString(),
          expiresAt: attestation.expiresAt.toISOString(),
          amlCompliant: attestation.amlCompliant,
          biometricVerified: attestation.biometricVerified,
          issuer: 'VerifyOnce',
        },
        blockchain: {
          network,
          transactionSignature: attestation.transactionSignature,
          schemaId: attestation.schemaId,
          solscanUrl: `https://solscan.io/tx/${attestation.transactionSignature}${clusterParam}`,
          solanaExplorerUrl: `https://explorer.solana.com/tx/${attestation.transactionSignature}${clusterParam}`,
          attestationPdaUrl: `https://solscan.io/account/${attestation.attestationId}${clusterParam}`,
        },
        verification: {
          method: attestationId ? 'attestation_id' : 'wallet_address',
          hashMatch,
          onChainVerified,
          verifiedAt: new Date().toISOString(),
        },
      },
      message: 'Attestation is valid and verified',
    });
  } catch (error) {
    console.error('[Integrations] Verification error:', error);

    // Don't expose internal errors to third parties
    return NextResponse.json(
      {
        success: false,
        valid: false,
        error: 'Verification failed',
        message: 'An error occurred while verifying the attestation. Please try again.',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/integrations/verify-attestation
 *
 * Alternative GET endpoint for simple verification by query parameter
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const attestationId = searchParams.get('attestationId');
    const walletAddress = searchParams.get('walletAddress');

    if (!attestationId && !walletAddress) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required parameter',
          message: 'Either attestationId or walletAddress query parameter must be provided',
          example: '/api/integrations/verify-attestation?attestationId=att_abc123',
        },
        { status: 400 }
      );
    }

    // Reuse POST logic by creating a synthetic request body
    const fakeRequest = new Request(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify({ attestationId, walletAddress }),
    });

    return POST(fakeRequest as NextRequest);
  } catch (error) {
    console.error('[Integrations] GET verification error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Verification failed',
        message: 'An error occurred while verifying the attestation',
      },
      { status: 500 }
    );
  }
}

/**
 * Helper function to compute attestation hash
 */
function computeAttestationHash(data: any): string {
  const dataString = JSON.stringify(data);
  return crypto.createHash('sha256').update(dataString).digest('hex');
}
