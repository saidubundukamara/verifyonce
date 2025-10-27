import { PrismaClient, Attestation, Prisma } from '@prisma/client';
import { prisma as prismaSingleton } from '@/lib/prisma';

/**
 * AttestationRepository
 *
 * Handles all database operations for Attestations.
 * Links on-chain Solana attestations with off-chain user data.
 */
export class AttestationRepository {
  private prisma: PrismaClient;

  constructor(prisma?: PrismaClient) {
    this.prisma = prisma ?? prismaSingleton;
  }

  /**
   * Create a new attestation
   */
  async create(data: Prisma.AttestationCreateInput): Promise<Attestation> {
    return await this.prisma.attestation.create({ data });
  }

  /**
   * Find attestation by ID
   */
  async findById(id: string): Promise<Attestation | null> {
    return await this.prisma.attestation.findUnique({
      where: { id },
      include: {
        user: true,
        verification: true,
        shares: true,
      },
    });
  }

  /**
   * Find attestation by attestation ID (on-chain ID)
   */
  async findByAttestationId(attestationId: string): Promise<Attestation | null> {
    return await this.prisma.attestation.findUnique({
      where: { attestationId },
    });
  }

  /**
   * Find attestation by transaction signature
   */
  async findByTransactionSignature(
    transactionSignature: string
  ): Promise<Attestation | null> {
    return await this.prisma.attestation.findUnique({
      where: { transactionSignature },
    });
  }

  /**
   * Find all attestations for a user
   */
  async findByUserId(userId: string): Promise<Attestation[]> {
    return await this.prisma.attestation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Find active attestations for a user
   */
  async findActiveByUserId(userId: string): Promise<Attestation[]> {
    return await this.prisma.attestation.findMany({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
        revokedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Update an attestation
   */
  async update(id: string, data: Prisma.AttestationUpdateInput): Promise<Attestation> {
    return await this.prisma.attestation.update({
      where: { id },
      data,
    });
  }

  /**
   * Revoke an attestation
   */
  async revoke(id: string, reason: string): Promise<Attestation> {
    return await this.prisma.attestation.update({
      where: { id },
      data: {
        isActive: false,
        revokedAt: new Date(),
        revocationReason: reason,
      },
    });
  }

  /**
   * Find expired attestations
   */
  async findExpired(): Promise<Attestation[]> {
    const now = new Date();
    return await this.prisma.attestation.findMany({
      where: {
        expiresAt: { lte: now },
        isActive: true,
      },
    });
  }

  /**
   * Deactivate expired attestations
   */
  async deactivateExpired(): Promise<number> {
    const now = new Date();
    const result = await this.prisma.attestation.updateMany({
      where: {
        expiresAt: { lte: now },
        isActive: true,
      },
      data: { isActive: false },
    });
    return result.count;
  }

  /**
   * Set retention period (7 years)
   */
  async setRetentionPeriod(
    id: string,
    retainUntil: Date
  ): Promise<Attestation> {
    return await this.prisma.attestation.update({
      where: { id },
      data: { retainUntil },
    });
  }

  /**
   * Find attestations past retention period
   */
  async findExpiredRetentions(): Promise<Attestation[]> {
    const now = new Date();
    return await this.prisma.attestation.findMany({
      where: {
        retainUntil: {
          lte: now,
          not: null,
        },
      },
    });
  }

  /**
   * Delete attestation (after retention period)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.attestation.delete({ where: { id } });
  }
}
