import { User as PrivyUser } from '@privy-io/react-auth';
import { AuthMethod, WalletType, User } from '@prisma/client';
import { UserService } from './user.service';
import { AuditService } from './audit.service';
import {
  segmentUser,
  type UserSegmentData,
} from '../utils/user-segmentation';

/**
 * AuthService
 *
 * Business logic for authentication using Privy.
 * Handles user creation, login, and session management.
 * Orchestrates UserService and AuditService.
 */
export class AuthService {
  constructor(
    private userService: UserService,
    private auditService: AuditService
  ) {}

  /**
   * Handle Privy authentication callback
   * Creates or updates user after successful authentication
   */
  async handlePrivyCallback(
    privyUser: PrivyUser,
    isNewUser: boolean,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{
    user: User;
    segment: UserSegmentData;
    isNewUser: boolean;
  }> {
    // Segment the user for personalized experience
    const segment = segmentUser(privyUser);

    // Get wallet address
    const walletAddress =
      privyUser.wallet?.address ||
      privyUser.linkedAccounts.find((a) => a.type === 'wallet')?.address;

    if (!walletAddress) {
      throw new Error('No wallet address found for user');
    }

    // Get authentication method
    const linkedAccount = privyUser.linkedAccounts[0];
    const authMethodMap: Record<string, AuthMethod> = {
      email: AuthMethod.EMAIL,
      phone: AuthMethod.SMS,
      google_oauth: AuthMethod.GOOGLE,
      apple_oauth: AuthMethod.APPLE,
      discord_oauth: AuthMethod.DISCORD,
      wallet: AuthMethod.WALLET,
      sms: AuthMethod.SMS,
    };
    const authMethod = authMethodMap[linkedAccount?.type] || AuthMethod.WALLET;

    // Determine wallet type
    const walletType =
      privyUser.wallet?.walletClientType === 'privy'
        ? WalletType.EMBEDDED
        : WalletType.EXTERNAL;

    let user: User;

    if (isNewUser) {
      // Create new user
      user = await this.userService.createUser({
        privyUserId: privyUser.id,
        walletAddress,
        authMethod,
        walletType,
        email: privyUser.email?.address,
        phone: privyUser.phone?.number,
        isCryptoNative: segment.segment === 'crypto_native',
        ipAddress,
        userAgent,
      });
    } else {
      // Find existing user
      const existingUser = await this.userService.findByPrivyId(privyUser.id);
      if (!existingUser) {
        throw new Error('User not found');
      }

      user = existingUser;

      // Update last login
      await this.userService.updateLastLogin(user.id);

      // Log login
      await this.auditService.logLogin(user.id, ipAddress, userAgent, true);
    }

    return {
      user,
      segment,
      isNewUser,
    };
  }

  /**
   * Handle user logout
   */
  async handleLogout(
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.auditService.logLogout(userId, ipAddress, userAgent);
  }

  /**
   * Verify user session (called on protected routes)
   */
  async verifySession(privyUserId: string): Promise<User> {
    const user = await this.userService.findByPrivyId(privyUserId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.deletedAt) {
      throw new Error('User account has been deleted');
    }

    return user;
  }

  /**
   * Get authentication redirect path based on user segment
   */
  getAuthRedirectPath(segment: UserSegmentData, isNewUser: boolean): string {
    if (isNewUser) {
      return segment.segment === 'crypto_native'
        ? '/onboarding/crypto'
        : '/onboarding/simple';
    }

    return '/dashboard';
  }

  /**
   * Validate authentication requirements
   */
  validateAuthData(privyUser: PrivyUser): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Check if user has wallet
    if (!privyUser.wallet && privyUser.linkedAccounts.length === 0) {
      errors.push('No wallet or linked account found');
    }

    // Check if wallet address exists
    const walletAddress =
      privyUser.wallet?.address ||
      privyUser.linkedAccounts.find((a) => a.type === 'wallet')?.address;
    if (!walletAddress) {
      errors.push('No wallet address found');
    }

    // Check if Privy user ID exists
    if (!privyUser.id) {
      errors.push('No Privy user ID found');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Extract user contact info from Privy user
   */
  extractContactInfo(privyUser: PrivyUser): {
    email?: string;
    phone?: string;
  } {
    return {
      email: privyUser.email?.address,
      phone: privyUser.phone?.number,
    };
  }

  /**
   * Check if user should see crypto-aware UI
   */
  shouldShowCryptoUI(user: User): boolean {
    return user.isCryptoNative;
  }

  /**
   * Log failed authentication attempt
   */
  async logFailedAuth(
    identifier: string,
    reason: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.auditService.log({
      actorType: 'system',
      action: 'USER_LOGIN' as any,
      resourceType: 'auth',
      description: `Failed authentication attempt: ${reason}`,
      metadata: {
        identifier,
        reason,
      },
      ipAddress,
      userAgent,
      success: false,
    });
  }

  /**
   * Get user authentication summary
   */
  async getAuthSummary(userId: string): Promise<{
    lastLogin: Date;
    authMethod: AuthMethod;
    walletType: WalletType | null;
    isCryptoNative: boolean;
    isVerified: boolean;
  }> {
    const user = await this.userService.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    return {
      lastLogin: user.updatedAt,
      authMethod: user.authMethod,
      walletType: user.walletType,
      isCryptoNative: user.isCryptoNative,
      isVerified: user.isVerified,
    };
  }
}
