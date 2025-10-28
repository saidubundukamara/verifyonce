import { PrismaClient, User, Prisma } from '@prisma/client';

/**
 * UserRepository
 *
 * Handles all database operations for Users.
 * Follows Repository pattern - pure database interactions only, no business logic.
 */
export class UserRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new user
   */
  async create(data: Prisma.UserCreateInput): Promise<User> {
    return await this.prisma.user.create({ data });
  }

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<User | null> {
    return await this.prisma.user.findUnique({
      where: { id },
      include: {
        personalData: true,
        verifications: true,
        attestations: true,
        documents: true,
        dataSubjectRequests: true,
      },
    });
  }

  /**
   * Find user by Privy user ID
   */
  async findByPrivyId(privyUserId: string): Promise<User | null> {
    return await this.prisma.user.findUnique({
      where: { privyUserId },
    });
  }

  /**
   * Find user by wallet address
   */
  async findByWalletAddress(walletAddress: string): Promise<User | null> {
    return await this.prisma.user.findUnique({
      where: { walletAddress },
    });
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    return await this.prisma.user.findFirst({
      where: { email },
    });
  }

  /**
   * Update user by ID
   */
  async update(id: string, data: Prisma.UserUpdateInput): Promise<User> {
    return await this.prisma.user.update({
      where: { id },
      data,
    });
  }

  /**
   * Soft delete user (GDPR-compliant)
   * Sets deletedAt timestamp and anonymizes PII
   */
  async softDelete(id: string): Promise<User> {
    return await this.prisma.user.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        email: null,
        phone: null,
      },
    });
  }

  /**
   * Hard delete user (permanent removal)
   * Should only be used after retention period expires
   */
  async hardDelete(id: string): Promise<void> {
    await this.prisma.user.delete({ where: { id } });
  }

  /**
   * Find all users (with optional filters)
   */
  async findMany(params?: {
    skip?: number;
    take?: number;
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithRelationInput;
  }): Promise<User[]> {
    const { skip, take, where, orderBy } = params || {};
    return await this.prisma.user.findMany({
      skip,
      take,
      where,
      orderBy,
    });
  }

  /**
   * Count users (with optional filters)
   */
  async count(where?: Prisma.UserWhereInput): Promise<number> {
    return await this.prisma.user.count({ where });
  }

  /**
   * Find inactive users for automated cleanup
   * Users inactive for more than specified days
   */
  async findInactiveUsers(inactiveDays: number): Promise<User[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - inactiveDays);

    return await this.prisma.user.findMany({
      where: {
        updatedAt: { lte: cutoffDate },
        deletedAt: null,
      },
    });
  }

  /**
   * Check if user exists by Privy ID
   */
  async existsByPrivyId(privyUserId: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { privyUserId },
    });
    return count > 0;
  }

  /**
   * Check if user exists by wallet address
   */
  async existsByWallet(walletAddress: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { walletAddress },
    });
    return count > 0;
  }
}
