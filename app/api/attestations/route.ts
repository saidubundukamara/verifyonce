import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import prisma from '@/lib/prisma';

/**
 * GET /api/attestations
 * List all attestations for the authenticated user
 */
export const GET = withAuth(async (request: NextRequest, { userId }) => {
  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'all'; // all, active, expiring, expired, revoked
    const level = searchParams.get('level'); // BASIC, ENHANCED, INSTITUTIONAL

    // IMPORTANT: userId from withAuth is the Privy user ID, not the database user ID
    // Resolve database user ID first
    const user = await prisma.user.findUnique({
      where: { privyUserId: userId },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    const attestationRepository = new AttestationRepository();

    // Fetch user's attestations using database user ID
    const attestations = await attestationRepository.findByUserId(user.id);

    // Apply filters
    let filtered = attestations;

    if (filter === 'active') {
      filtered = attestations.filter(a => a.isActive && !a.revokedAt && a.expiresAt > new Date());
    } else if (filter === 'expiring') {
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      filtered = attestations.filter(
        a => a.isActive && !a.revokedAt && a.expiresAt <= thirtyDaysFromNow && a.expiresAt > new Date()
      );
    } else if (filter === 'expired') {
      filtered = attestations.filter(a => a.expiresAt <= new Date());
    } else if (filter === 'revoked') {
      filtered = attestations.filter(a => a.revokedAt !== null);
    }

    if (level) {
      filtered = filtered.filter(a => a.verificationLevel === level);
    }

    // Sort by creation date (newest first)
    filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    // Calculate summary statistics
    const stats = {
      total: attestations.length,
      active: attestations.filter(a => a.isActive && !a.revokedAt && a.expiresAt > new Date()).length,
      expiring: attestations.filter(a => {
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
        return a.isActive && !a.revokedAt && a.expiresAt <= thirtyDaysFromNow && a.expiresAt > new Date();
      }).length,
      expired: attestations.filter(a => a.expiresAt <= new Date()).length,
      revoked: attestations.filter(a => a.revokedAt !== null).length,
    };

    // Determine network for blockchain links
    const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    const clusterParam = network === 'devnet' ? '?cluster=devnet' : network === 'testnet' ? '?cluster=testnet' : '';

    return NextResponse.json({
      success: true,
      attestations: filtered.map(a => ({
        id: a.id,
        attestationId: a.attestationId,
        verificationLevel: a.verificationLevel,
        jurisdiction: a.jurisdiction,
        issuedAt: a.issuedAt,
        expiresAt: a.expiresAt,
        revokedAt: a.revokedAt,
        isActive: a.isActive,
        amlCompliant: a.amlCompliant,
        riskScore: a.riskScore,
        biometricVerified: a.biometricVerified,
        transactionSignature: a.transactionSignature,
        blockchain: {
          network,
          solscanUrl: `https://solscan.io/tx/${a.transactionSignature}${clusterParam}`,
        },
        status: getAttestationStatus(a),
      })),
      stats,
    });
  } catch (error) {
    console.error('Error fetching attestations:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch attestations' },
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
