import { NextRequest } from 'next/server';
import {
  withAuth,
  createSuccessResponse,
  createErrorResponse,
  getClientIp,
  getUserAgent,
} from '@/lib/middleware/auth';
import { UserRepository } from '@/lib/repositories/user.repository';
import { PersonalDataRepository } from '@/lib/repositories/personal-data.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { UserService } from '@/lib/services/user.service';
import { AuditService } from '@/lib/services/audit.service';
import prisma from '@/lib/prisma';

/**
 * GET /api/user/profile
 *
 * Returns the user's detailed profile including stats.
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
    // Get user by Privy ID first
    const user = await userService.findByPrivyId(userId);

    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    // Get user stats using database ID
    const stats = await userService.getUserStats(user.id);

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
      stats,
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    return createErrorResponse('Internal server error', 500);
  }
});

/**
 * PUT /api/user/profile
 *
 * Updates the user's profile information.
 * Protected route - requires valid Privy authentication.
 */
export const PUT = withAuth(async (request: NextRequest, { userId }) => {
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
    // Get user by Privy ID first
    const user = await userService.findByPrivyId(userId);

    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    // Parse request body
    const body = await request.json();
    const { email, phone } = body;

    // Validate input
    if (!email && !phone) {
      return createErrorResponse('At least one field (email or phone) is required', 400);
    }

    // Update profile using database ID
    const updatedUser = await userService.updateProfile(user.id, {
      email,
      phone,
    });

    return createSuccessResponse({
      user: {
        id: updatedUser.id,
        walletAddress: updatedUser.walletAddress,
        email: updatedUser.email,
        phone: updatedUser.phone,
        updatedAt: updatedUser.updatedAt,
      },
      message: 'Profile updated successfully',
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    return createErrorResponse('Internal server error', 500);
  }
});
