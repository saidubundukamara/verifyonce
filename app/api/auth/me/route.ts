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
 * GET /api/auth/me
 *
 * Returns the currently authenticated user's profile.
 * If user doesn't exist in database, auto-creates from Privy data.
 * Protected route - requires valid Privy authentication.
 */
export const GET = withAuth(async (request: NextRequest, { userId }) => {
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

    // IMPORTANT: userId from withAuth is the Privy user ID, not the database user ID
    // Find user by Privy ID (not database ID)
    let user = await userService.findByPrivyId(userId);

    // If user doesn't exist, create from Privy data
    if (!user) {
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

      // Extract auth method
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
        } else if (primaryAccount.type === 'apple_oauth') {
          authMethod = 'APPLE';
        } else if (primaryAccount.type === 'discord_oauth') {
          authMethod = 'DISCORD';
        } else {
          // Default to EMAIL for other oauth providers
          authMethod = 'EMAIL';
        }
      }

      // Extract wallet info
      // Note: Privy embedded wallets have walletClientType === 'privy'
      if (privyUser.wallet) {
        walletAddress = privyUser.wallet.address;
        walletType = privyUser.wallet.walletClientType === 'privy' ? 'EMBEDDED' : 'EXTERNAL';
      }

      // Determine if crypto-native (external wallet users)
      // Embedded wallets have walletClientType === 'privy'
      const isCryptoNative = privyUser.wallet?.walletClientType !== 'privy';

      // Create user in database
      user = await userService.createUser({
        privyUserId: userId,
        walletAddress,
        authMethod,
        walletType,
        email: email || undefined,
        phone: phone || undefined,
        isCryptoNative,
      });

      console.log('Auto-created user from Privy data:', user.id);
    }

    // Get user stats
    const stats = await userService.getUserStats(user.id);
    const segment = userService.getUserSegment(user);

    // Return user profile (exclude sensitive fields)
    return createSuccessResponse({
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
    console.error('Error fetching user:', error);
    return createErrorResponse('Internal server error', 500);
  }
});
