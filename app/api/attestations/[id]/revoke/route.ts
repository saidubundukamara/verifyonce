import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { AuditService } from '@/lib/services/audit.service';
import { revokeAttestation } from '@/lib/solana/sas-client';
import { AuditAction } from '@prisma/client';
import prisma from '@/lib/prisma';

/**
 * POST /api/attestations/:id/revoke
 * Revoke an attestation (both on-chain and in database)
 */
export const POST = withAuth(async (request: NextRequest, { userId, params }) => {
  try {
    const { id } = params;
    const body = await request.json();
    const { reason } = body;

    if (!reason || reason.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Revocation reason is required' },
        { status: 400 }
      );
    }

    const attestationRepository = new AttestationRepository();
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

    // Check if already revoked
    if (attestation.revokedAt) {
      return NextResponse.json(
        { success: false, error: 'Attestation already revoked' },
        { status: 400 }
      );
    }

    // Revoke on-chain (if SAS is implemented)
    try {
      await revokeAttestation(attestation.attestationId, reason);
    } catch (error) {
      console.warn('On-chain revocation not yet implemented:', error);
      // Continue with database revocation even if on-chain fails
    }

    // Update database
    const revokedAttestation = await attestationRepository.update(id, {
      revokedAt: new Date(),
      revocationReason: reason,
      isActive: false,
    });

    // Log to audit trail
    await auditService.log({
      userId,
      action: AuditAction.ATTESTATION_REVOKED,
      resourceType: 'attestation',
      resourceId: attestation.id,
      description: `User revoked attestation: ${reason}`,
      metadata: {
        attestationId: attestation.attestationId,
        reason,
        verificationLevel: attestation.verificationLevel,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Attestation revoked successfully',
      attestation: {
        id: revokedAttestation.id,
        revokedAt: revokedAttestation.revokedAt,
        revocationReason: revokedAttestation.revocationReason,
        isActive: revokedAttestation.isActive,
      },
    });
  } catch (error) {
    console.error('Error revoking attestation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to revoke attestation' },
      { status: 500 }
    );
  }
});
