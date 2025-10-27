import { PrismaClient, PersonalData, Prisma } from '@prisma/client';

/**
 * PersonalDataRepository
 *
 * Handles all database operations for PersonalData (PII).
 * All PII must be encrypted before being passed to this repository.
 */
export class PersonalDataRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create personal data for a user
   */
  async create(data: Prisma.PersonalDataCreateInput): Promise<PersonalData> {
    return await this.prisma.personalData.create({ data });
  }

  /**
   * Find personal data by user ID
   */
  async findByUserId(userId: string): Promise<PersonalData | null> {
    return await this.prisma.personalData.findUnique({
      where: { userId },
    });
  }

  /**
   * Update personal data
   */
  async update(
    userId: string,
    data: Prisma.PersonalDataUpdateInput
  ): Promise<PersonalData> {
    return await this.prisma.personalData.update({
      where: { userId },
      data,
    });
  }

  /**
   * Delete personal data (GDPR Article 17)
   */
  async delete(userId: string): Promise<void> {
    await this.prisma.personalData.delete({
      where: { userId },
    });
  }

  /**
   * Schedule personal data for deletion
   */
  async scheduleForDeletion(
    userId: string,
    deleteAt: Date
  ): Promise<PersonalData> {
    return await this.prisma.personalData.update({
      where: { userId },
      data: { deleteScheduledAt: deleteAt },
    });
  }

  /**
   * Find personal data scheduled for deletion
   */
  async findScheduledForDeletion(): Promise<PersonalData[]> {
    const now = new Date();
    return await this.prisma.personalData.findMany({
      where: {
        deleteScheduledAt: {
          lte: now,
          not: null,
        },
      },
    });
  }

  /**
   * Check if personal data exists for user
   */
  async exists(userId: string): Promise<boolean> {
    const count = await this.prisma.personalData.count({
      where: { userId },
    });
    return count > 0;
  }
}
