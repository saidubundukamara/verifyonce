import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { AuditService } from '@/lib/services/audit.service';
import { AuditAction } from '@prisma/client';
import { nanoid } from 'nanoid';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/attestations/:id/share
 * Create a shareable link for an attestation
 */
export const POST = withAuth(async (request: NextRequest, { userId, params }) => {
  try {
    const { id } = params;
    const body = await request.json();
    const {
      sharedWith,
      appName,
      accessType = 'verify',
      dataFields,
      expiresIn, // days
    } = body;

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

    // Check if attestation is active
    if (!attestation.isActive || attestation.revokedAt) {
      return NextResponse.json(
        { success: false, error: 'Cannot share revoked or inactive attestation' },
        { status: 400 }
      );
    }

    // Calculate expiry
    let expiresAt: Date | null = null;
    if (expiresIn) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + expiresIn);
    }

    // Generate unique share ID
    const shareId = nanoid(16);
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://verifyonce.com';
    const deepLink = `${baseUrl}/verify/shared/${shareId}`;

    // Create attestation share record
    const share = await prisma.attestationShare.create({
      data: {
        id: shareId,
        attestationId: attestation.id,
        sharedWith: sharedWith || 'public',
        appName,
        accessType,
        dataFields: dataFields ? JSON.parse(JSON.stringify(dataFields)) : null,
        expiresAt,
        isActive: true,
        accessCount: 0,
      },
    });

    // Log to audit trail
    await auditService.log({
      userId,
      action: AuditAction.ATTESTATION_SHARED,
      resourceType: 'attestation',
      resourceId: attestation.id,
      description: `User shared attestation with ${sharedWith || 'public'}`,
      metadata: {
        shareId: share.id,
        sharedWith: sharedWith || 'public',
        appName,
        expiresAt,
        dataFields,
      },
    });

    return NextResponse.json({
      success: true,
      share: {
        id: share.id,
        deepLink,
        qrCodeUrl: `${baseUrl}/api/attestations/${id}/qr-code?shareId=${shareId}`,
        sharedWith: share.sharedWith,
        appName: share.appName,
        accessType: share.accessType,
        expiresAt: share.expiresAt,
        createdAt: share.createdAt,
      },
    });
  } catch (error) {
    console.error('Error creating attestation share:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create share link' },
      { status: 500 }
    );
  }
});

/**
 * GET /api/attestations/:id/share
 * List all shares for an attestation
 */
export const GET = withAuth(async (request: NextRequest, { userId, params }) => {
  try {
    const { id } = params;

    const attestationRepository = new AttestationRepository();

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

    // Fetch shares
    const shares = await prisma.attestationShare.findMany({
      where: {
        attestationId: attestation.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://verifyonce.com';

    return NextResponse.json({
      success: true,
      shares: shares.map(share => ({
        id: share.id,
        deepLink: `${baseUrl}/verify/shared/${share.id}`,
        sharedWith: share.sharedWith,
        appName: share.appName,
        accessType: share.accessType,
        expiresAt: share.expiresAt,
        revokedAt: share.revokedAt,
        isActive: share.isActive,
        accessCount: share.accessCount,
        lastAccessedAt: share.lastAccessedAt,
        createdAt: share.createdAt,
        status: getShareStatus(share),
      })),
    });
  } catch (error) {
    console.error('Error fetching attestation shares:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch shares' },
      { status: 500 }
    );
  }
});

function getShareStatus(share: any): string {
  if (share.revokedAt) return 'revoked';
  if (share.expiresAt && share.expiresAt <= new Date()) return 'expired';
  if (!share.isActive) return 'inactive';
  return 'active';
}
