import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { VerificationRepository } from '@/lib/repositories/verification.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { AuditService } from '@/lib/services/audit.service';
import { AuditAction } from '@prisma/client';
import prisma from '@/lib/prisma';

/**
 * GET /api/attestations/:id
 * Get detailed attestation information
 */
export const GET = withAuth(async (request: NextRequest, { userId, params }) => {
  try {
    const { id } = params;

    const attestationRepository = new AttestationRepository();
    const verificationRepository = new VerificationRepository(prisma);
    const auditLogRepository = new AuditLogRepository(prisma);
    const auditService = new AuditService(auditLogRepository);

    // Fetch attestation
    const attestation = await attestationRepository.findById(id);

    if (!attestation) {
      return NextResponse.json(
        { success: false, error: 'Attestation not found' },
        { status: 404 }
      );
    }

    // Verify ownership
    if (attestation.userId !== userId) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    // Fetch associated verification
    const verification = attestation.verificationId
      ? await verificationRepository.findById(attestation.verificationId)
      : null;

    // Log attestation view
    await auditService.log({
      userId,
      action: AuditAction.ATTESTATION_VIEWED,
      resourceType: 'attestation',
      resourceId: attestation.id,
      description: 'User viewed attestation details',
      metadata: {
        attestationId: attestation.attestationId,
        verificationLevel: attestation.verificationLevel,
      },
    });

    // Determine network and generate blockchain explorer URLs
    const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    const clusterParam = network === 'devnet' ? '?cluster=devnet' : network === 'testnet' ? '?cluster=testnet' : '';

    return NextResponse.json({
      success: true,
      attestation: {
        id: attestation.id,
        attestationId: attestation.attestationId,
        attestationHash: attestation.attestationHash,
        transactionSignature: attestation.transactionSignature,
        schemaId: attestation.schemaId,
        attestationData: attestation.attestationData,
        verificationLevel: attestation.verificationLevel,
        jurisdiction: attestation.jurisdiction,
        amlCompliant: attestation.amlCompliant,
        riskScore: attestation.riskScore,
        biometricVerified: attestation.biometricVerified,
        issuedAt: attestation.issuedAt,
        expiresAt: attestation.expiresAt,
        revokedAt: attestation.revokedAt,
        revocationReason: attestation.revocationReason,
        isActive: attestation.isActive,
        createdAt: attestation.createdAt,
        verification: verification ? {
          id: verification.id,
          status: verification.status,
          provider: verification.provider,
          completedAt: verification.completedAt,
        } : null,
        blockchain: {
          network: network,
          transactionSignature: attestation.transactionSignature,
          attestationAddress: attestation.attestationId,
          schemaId: attestation.schemaId,
          // Explorer URLs
          solscanUrl: `https://solscan.io/tx/${attestation.transactionSignature}${clusterParam}`,
          solanaExplorerUrl: `https://explorer.solana.com/tx/${attestation.transactionSignature}${clusterParam}`,
          // Attestation PDA on Solscan
          attestationPdaUrl: `https://solscan.io/account/${attestation.attestationId}${clusterParam}`,
        },
        status: getAttestationStatus(attestation),
      },
    });
  } catch (error) {
    console.error('Error fetching attestation details:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch attestation details' },
      { status: 500 }
    );
  }
});

function getAttestationStatus(attestation: any): string {
  if (attestation.revokedAt) return 'revoked';
  if (attestation.expiresAt <= new Date()) return 'expired';

  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
  if (attestation.expiresAt <= thirtyDaysFromNow) return 'expiring';

  return 'active';
}
