import { PrismaClient, BiometricData, Prisma } from '@prisma/client';

/**
 * BiometricDataRepository
 *
 * Handles all database operations for BiometricData.
 * GDPR Article 9: Special category data requiring explicit consent.
 * BIPA Compliance: Auto-delete after 90 days.
 */
export class BiometricDataRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create new biometric data
   */
  async create(data: Prisma.BiometricDataCreateInput): Promise<BiometricData> {
    return await this.prisma.biometricData.create({ data });
  }

  /**
   * Find biometric data by ID
   */
  async findById(id: string): Promise<BiometricData | null> {
    return await this.prisma.biometricData.findUnique({
      where: { id },
      include: {
        user: true,
        consent: true,
      },
    });
  }

  /**
   * Find all biometric data for a user
   */
  async findByUserId(userId: string): Promise<BiometricData[]> {
    return await this.prisma.biometricData.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Find biometric data scheduled for deletion (90 days)
   */
  async findScheduledForDeletion(): Promise<BiometricData[]> {
    const now = new Date();
    return await this.prisma.biometricData.findMany({
      where: {
        deleteAt: {
          lte: now,
        },
        deletedAt: null,
      },
    });
  }

  /**
   * Delete biometric data (BIPA compliance - after 90 days)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.biometricData.delete({ where: { id } });
  }

  /**
   * Delete all biometric data for a user
   */
  async deleteByUserId(userId: string): Promise<number> {
    const result = await this.prisma.biometricData.deleteMany({
      where: { userId },
    });
    return result.count;
  }

  /**
   * Mark biometric data as deleted (soft delete)
   */
  async markDeleted(id: string): Promise<BiometricData> {
    return await this.prisma.biometricData.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Count biometric data for user
   */
  async countByUserId(userId: string): Promise<number> {
    return await this.prisma.biometricData.count({
      where: { userId, deletedAt: null },
    });
  }
}
