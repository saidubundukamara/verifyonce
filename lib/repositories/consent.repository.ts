import { PrismaClient, Consent, Prisma, ConsentType } from '@prisma/client';

/**
 * ConsentRepository
 *
 * Handles all database operations for Consent records.
 * GDPR Articles 6 & 9: Consent management and tracking.
 */
export class ConsentRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new consent record
   */
  async create(data: Prisma.ConsentCreateInput): Promise<Consent> {
    return await this.prisma.consent.create({ data });
  }

  /**
   * Find consent by ID
   */
  async findById(id: string): Promise<Consent | null> {
    return await this.prisma.consent.findUnique({
      where: { id },
      include: {
        user: true,
      },
    });
  }

  /**
   * Find all consents for a user
   */
  async findByUserId(userId: string): Promise<Consent[]> {
    return await this.prisma.consent.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Find specific consent type for user
   */
  async findByUserAndType(
    userId: string,
    consentType: ConsentType
  ): Promise<Consent | null> {
    return await this.prisma.consent.findFirst({
      where: {
        userId,
        consentType,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Check if user has given consent for specific type
   */
  async hasConsent(userId: string, consentType: ConsentType): Promise<boolean> {
    const consent = await this.prisma.consent.findFirst({
      where: {
        userId,
        consentType,
        consentGiven: true,
        withdrawnAt: null,
      },
    });
    return consent !== null;
  }

  /**
   * Record consent given
   */
  async recordConsent(
    userId: string,
    consentType: ConsentType,
    consentText: string,
    consentMethod: string,
    consentVersion: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<Consent> {
    return await this.prisma.consent.create({
      data: {
        user: { connect: { id: userId } },
        consentType,
        consentGiven: true,
        consentText,
        consentMethod,
        consentVersion,
        givenAt: new Date(),
        ipAddress,
        userAgent,
      },
    });
  }

  /**
   * Withdraw consent
   */
  async withdraw(id: string): Promise<Consent> {
    return await this.prisma.consent.update({
      where: { id },
      data: {
        consentGiven: false,
        withdrawnAt: new Date(),
      },
    });
  }

  /**
   * Find active consents for user
   */
  async findActiveConsents(userId: string): Promise<Consent[]> {
    return await this.prisma.consent.findMany({
      where: {
        userId,
        consentGiven: true,
        withdrawnAt: null,
      },
    });
  }

  /**
   * Find expired consents
   */
  async findExpiredConsents(): Promise<Consent[]> {
    const now = new Date();
    return await this.prisma.consent.findMany({
      where: {
        expiresAt: {
          lte: now,
          not: null,
        },
        consentGiven: true,
      },
    });
  }

  /**
   * Delete consent record
   */
  async delete(id: string): Promise<void> {
    await this.prisma.consent.delete({ where: { id } });
  }

  /**
   * Delete all consents for user
   */
  async deleteByUserId(userId: string): Promise<number> {
    const result = await this.prisma.consent.deleteMany({
      where: { userId },
    });
    return result.count;
  }
}
