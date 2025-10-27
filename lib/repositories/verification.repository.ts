import {
  PrismaClient,
  Verification,
  Prisma,
  VerificationStatus,
} from '@prisma/client';

/**
 * VerificationRepository
 *
 * Handles all database operations for Verifications.
 * Retained for 7 years per AML/KYC regulations.
 */
export class VerificationRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new verification
   */
  async create(data: Prisma.VerificationCreateInput): Promise<Verification> {
    return await this.prisma.verification.create({ data });
  }

  /**
   * Find verification by ID
   */
  async findById(id: string): Promise<Verification | null> {
    return await this.prisma.verification.findUnique({
      where: { id },
      include: {
        user: true,
        attestations: true,
        documents: true,
      },
    });
  }

  /**
   * Find all verifications for a user
   */
  async findByUserId(userId: string): Promise<Verification[]> {
    return await this.prisma.verification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Update verification status
   */
  async updateStatus(
    id: string,
    status: VerificationStatus,
    additionalData?: Prisma.VerificationUpdateInput
  ): Promise<Verification> {
    return await this.prisma.verification.update({
      where: { id },
      data: {
        status,
        ...additionalData,
      },
    });
  }

  /**
   * Set retention period (7 years from completion)
   */
  async setRetentionPeriod(
    id: string,
    retainUntil: Date
  ): Promise<Verification> {
    return await this.prisma.verification.update({
      where: { id },
      data: { retainUntil },
    });
  }

  /**
   * Find verifications past retention period (for automated deletion)
   */
  async findExpiredRetentions(): Promise<Verification[]> {
    const now = new Date();
    return await this.prisma.verification.findMany({
      where: {
        retainUntil: {
          lte: now,
          not: null,
        },
      },
    });
  }

  /**
   * Find pending verifications
   */
  async findPending(): Promise<Verification[]> {
    return await this.prisma.verification.findMany({
      where: {
        status: VerificationStatus.PENDING,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Find processing verifications
   */
  async findProcessing(): Promise<Verification[]> {
    return await this.prisma.verification.findMany({
      where: {
        status: VerificationStatus.PROCESSING,
      },
    });
  }

  /**
   * Update verification
   */
  async update(
    id: string,
    data: Prisma.VerificationUpdateInput
  ): Promise<Verification> {
    return await this.prisma.verification.update({
      where: { id },
      data,
    });
  }

  /**
   * Find verification by provider reference
   */
  async findByProviderVerificationId(
    providerReference: string
  ): Promise<Verification | null> {
    return await this.prisma.verification.findFirst({
      where: { providerReference },
    });
  }

  /**
   * Update verification with provider reference
   */
  async updateProviderReference(
    id: string,
    providerReference: string
  ): Promise<Verification> {
    return await this.prisma.verification.update({
      where: { id },
      data: { providerReference },
    });
  }

  /**
   * Complete verification
   */
  async complete(
    id: string,
    data: Prisma.VerificationUpdateInput
  ): Promise<Verification> {
    return await this.prisma.verification.update({
      where: { id },
      data: {
        ...data,
        completedAt: new Date(),
      },
    });
  }

  /**
   * Delete verification (after retention period)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.verification.delete({ where: { id } });
  }
}
