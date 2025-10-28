import { AuthMethod, WalletType, User } from '@prisma/client';
import { UserRepository } from '../repositories/user.repository';
import { PersonalDataRepository } from '../repositories/personal-data.repository';
import { AuditService } from './audit.service';
import { AuditAction } from '@prisma/client';

/**
 * UserService
 *
 * Business logic for user management.
 * Orchestrates UserRepository, PersonalDataRepository, and AuditService.
 */
export class UserService {
  constructor(
    private userRepository: UserRepository,
    private personalDataRepository: PersonalDataRepository,
    private auditService: AuditService
  ) {}

  /**
   * Create a new user from Privy authentication
   */
  async createUser(data: {
    privyUserId: string;
    walletAddress?: string | null;
    authMethod: AuthMethod;
    walletType?: WalletType | null;
    email?: string;
    phone?: string;
    isCryptoNative: boolean;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<User> {
    // Check if user already exists
    const existingUser = await this.userRepository.findByPrivyId(
      data.privyUserId
    );
    if (existingUser) {
      throw new Error('User already exists');
    }

    // Create user
    const user = await this.userRepository.create({
      privyUserId: data.privyUserId,
      walletAddress: data.walletAddress,
      authMethod: data.authMethod,
      walletType: data.walletType,
      email: data.email,
      phone: data.phone,
      isCryptoNative: data.isCryptoNative,
      isVerified: false,
    });

    // Log user creation
    await this.auditService.log({
      userId: user.id,
      actorId: user.id,
      actorType: 'user',
      action: AuditAction.USER_CREATED,
      resourceType: 'user',
      resourceId: user.id,
      description: `User created via ${data.authMethod}`,
      metadata: {
        authMethod: data.authMethod,
        walletType: data.walletType,
        isCryptoNative: data.isCryptoNative,
      },
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
    });

    return user;
  }

  /**
   * Find user by Privy ID
   */
  async findByPrivyId(privyUserId: string): Promise<User | null> {
    return await this.userRepository.findByPrivyId(privyUserId);
  }

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<User | null> {
    return await this.userRepository.findById(id);
  }

  /**
   * Find user by wallet address
   */
  async findByWallet(walletAddress: string): Promise<User | null> {
    return await this.userRepository.findByWalletAddress(walletAddress);
  }

  /**
   * Update user profile
   */
  async updateProfile(
    userId: string,
    data: {
      email?: string;
      phone?: string;
      walletAddress?: string;
      authMethod?: AuthMethod;
      walletType?: WalletType;
      isCryptoNative?: boolean;
    }
  ): Promise<User> {
    const updatedUser = await this.userRepository.update(userId, data);

    await this.auditService.log({
      userId,
      actorId: userId,
      actorType: 'user',
      action: AuditAction.USER_UPDATED,
      resourceType: 'user',
      resourceId: userId,
      description: 'User profile updated',
      metadata: { updatedFields: Object.keys(data) },
    });

    return updatedUser;
  }

  /**
   * Update last login timestamp
   */
  async updateLastLogin(userId: string): Promise<void> {
    await this.userRepository.update(userId, {
      updatedAt: new Date(),
    });
  }

  /**
   * Mark user as verified (after successful KYC)
   */
  async markAsVerified(userId: string): Promise<User> {
    const user = await this.userRepository.update(userId, {
      isVerified: true,
    });

    await this.auditService.log({
      userId,
      actorType: 'system',
      action: AuditAction.USER_UPDATED,
      resourceType: 'user',
      resourceId: userId,
      description: 'User marked as verified after successful KYC',
      metadata: { isVerified: true },
    });

    return user;
  }

  /**
   * Get user with related data
   */
  async getUserWithDetails(userId: string): Promise<User | null> {
    return await this.userRepository.findById(userId);
  }

  /**
   * Check if user exists by Privy ID
   */
  async existsByPrivyId(privyUserId: string): Promise<boolean> {
    return await this.userRepository.existsByPrivyId(privyUserId);
  }

  /**
   * Check if user exists by wallet
   */
  async existsByWallet(walletAddress: string): Promise<boolean> {
    return await this.userRepository.existsByWallet(walletAddress);
  }

  /**
   * Determine user segment for UX personalization
   */
  getUserSegment(user: User): 'crypto_native' | 'mainstream_consumer' {
    return user.isCryptoNative ? 'crypto_native' : 'mainstream_consumer';
  }

  /**
   * Get user statistics
   */
  async getUserStats(userId: string): Promise<{
    verifications: number;
    attestations: number;
    documents: number;
    dataRequests: number;
  }> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const userWithRelations = user as any;

    return {
      verifications: userWithRelations.verifications?.length || 0,
      attestations: userWithRelations.attestations?.length || 0,
      documents: userWithRelations.documents?.length || 0,
      dataRequests: userWithRelations.dataSubjectRequests?.length || 0,
    };
  }

  /**
   * Soft delete user (GDPR)
   */
  async softDeleteUser(userId: string): Promise<void> {
    await this.userRepository.softDelete(userId);

    await this.auditService.logDataDeletion(
      userId,
      'User requested account deletion',
      userId
    );
  }
}
