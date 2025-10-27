import { NextRequest } from 'next/server';
import { withAuth, createSuccessResponse, createErrorResponse } from '@/lib/middleware/auth';
import { UserRepository } from '@/lib/repositories/user.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { UserService } from '@/lib/services/user.service';
import { PersonalDataRepository } from '@/lib/repositories/personal-data.repository';
import { AuditService } from '@/lib/services/audit.service';
import { PrivyClient } from '@privy-io/server-auth';
import { AuthMethod, WalletType } from '@prisma/client';
import prisma from '@/lib/prisma';

/**
 * POST /api/auth/sync-user
 *
 * Syncs or creates user from Privy authentication data.
 * This is called automatically after successful login to capture wallet information.
 * Protected route - requires valid Privy authentication.
 */
export const POST = withAuth(async (request: NextRequest, { userId }) => {
  try {
    // Initialize repositories
    const userRepository = new UserRepository(prisma);
    const personalDataRepository = new PersonalDataRepository(prisma);
    const auditLogRepository = new AuditLogRepository(prisma);

    // Initialize services
    const auditService = new AuditService(auditLogRepository);
    const userService = new UserService(
      userRepository,
      personalDataRepository,
      auditService
    );

    // Check if user already exists
    let user = await userService.findByPrivyId(userId);
    let isNewUser = false;

    // Fetch full user data from Privy
    const privyClient = new PrivyClient(
      process.env.NEXT_PUBLIC_PRIVY_APP_ID!,
      process.env.PRIVY_APP_SECRET!
    );

    const privyUser = await privyClient.getUser(userId);

    // Determine auth method and wallet info
    const linkedAccounts = privyUser.linkedAccounts || [];
    const primaryAccount = linkedAccounts[0];

    let authMethod: AuthMethod = 'EMAIL';
    let walletAddress: string | null = null;
    let walletType: WalletType | null = null;
    let email: string | null = null;
    let phone: string | null = null;

    // Extract auth method from primary linked account
    if (primaryAccount) {
      if (primaryAccount.type === 'wallet') {
        authMethod = 'WALLET';
      } else if (primaryAccount.type === 'email') {
        authMethod = 'EMAIL';
        email = primaryAccount.address;
      } else if (primaryAccount.type === 'phone') {
        authMethod = 'SMS';
        phone = primaryAccount.number;
      } else if (primaryAccount.type === 'google_oauth') {
        authMethod = 'GOOGLE';
        email = primaryAccount.email || null;
      } else if (primaryAccount.type === 'apple_oauth') {
        authMethod = 'APPLE';
        email = primaryAccount.email || null;
      } else if (primaryAccount.type === 'discord_oauth') {
        authMethod = 'DISCORD';
        email = primaryAccount.email || null;
      }
    }

    // Extract wallet info
    // Note: Privy embedded wallets have walletClientType === 'privy'
    // External wallets have types like 'phantom', 'solflare', etc.
    if (privyUser.wallet) {
      walletAddress = privyUser.wallet.address;
      const clientType = privyUser.wallet.walletClientType;
      walletType = clientType === 'privy' ? 'EMBEDDED' : 'EXTERNAL';
    }

    // Determine if crypto-native
    // Crypto-native users connect external wallets (walletClientType !== 'privy')
    const isCryptoNative = privyUser.wallet?.walletClientType !== 'privy';

    if (!user) {
      // Create new user
      user = await userService.createUser({
        privyUserId: userId,
        walletAddress,
        authMethod,
        walletType,
        email: email || undefined,
        phone: phone || undefined,
        isCryptoNative,
      });

      isNewUser = true;
      console.log('[Auth Sync] Created new user:', {
        userId: user.id,
        walletAddress,
        authMethod,
        walletType,
        isCryptoNative,
      });
    } else {
      // Update existing user with latest info
      user = await userService.updateProfile(user.id, {
        walletAddress: walletAddress || undefined,
        authMethod,
        walletType: walletType || undefined,
        email: email || undefined,
        phone: phone || undefined,
        isCryptoNative,
      });

      console.log('[Auth Sync] Updated existing user:', {
        userId: user.id,
        walletAddress,
        authMethod,
        walletType,
        isCryptoNative,
      });
    }

    // Get user stats and segment
    const stats = await userService.getUserStats(user.id);
    const segment = userService.getUserSegment(user);

    return createSuccessResponse({
      success: true,
      isNewUser,
      user: {
        id: user.id,
        walletAddress: user.walletAddress,
        authMethod: user.authMethod,
        walletType: user.walletType,
        email: user.email,
        phone: user.phone,
        isCryptoNative: user.isCryptoNative,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      segment,
      stats,
    });
  } catch (error) {
    console.error('[Auth Sync] Error syncing user:', error);
    return createErrorResponse('Failed to sync user data', 500);
  }
});
