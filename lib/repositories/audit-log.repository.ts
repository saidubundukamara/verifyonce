import { PrismaClient, AuditLog, Prisma, AuditAction } from '@prisma/client';

/**
 * AuditLogRepository
 *
 * Handles all database operations for Audit Logs.
 * Immutable audit trail for GDPR accountability.
 * Retained for 7 years minimum.
 */
export class AuditLogRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new audit log entry
   */
  async create(data: Prisma.AuditLogCreateInput): Promise<AuditLog> {
    return await this.prisma.auditLog.create({ data });
  }

  /**
   * Find audit log by ID
   */
  async findById(id: string): Promise<AuditLog | null> {
    return await this.prisma.auditLog.findUnique({
      where: { id },
    });
  }

  /**
   * Find all audit logs for a user (GDPR access request)
   */
  async findByUserId(
    userId: string,
    limit: number = 1000
  ): Promise<AuditLog[]> {
    return await this.prisma.auditLog.findMany({
      where: { userId },
      orderBy: { timestamp: 'desc' },
      take: limit,
    });
  }

  /**
   * Find audit logs by action type
   */
  async findByAction(action: AuditAction): Promise<AuditLog[]> {
    return await this.prisma.auditLog.findMany({
      where: { action },
      orderBy: { timestamp: 'desc' },
    });
  }

  /**
   * Find audit logs by resource type and ID
   */
  async findByResource(
    resourceType: string,
    resourceId: string
  ): Promise<AuditLog[]> {
    return await this.prisma.auditLog.findMany({
      where: {
        resourceType,
        resourceId,
      },
      orderBy: { timestamp: 'desc' },
    });
  }

  /**
   * Find audit logs by actor (staff member or system)
   */
  async findByActor(
    actorId: string,
    actorType: string
  ): Promise<AuditLog[]> {
    return await this.prisma.auditLog.findMany({
      where: {
        actorId,
        actorType,
      },
      orderBy: { timestamp: 'desc' },
    });
  }

  /**
   * Find audit logs within time range
   */
  async findByTimeRange(startDate: Date, endDate: Date): Promise<AuditLog[]> {
    return await this.prisma.auditLog.findMany({
      where: {
        timestamp: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { timestamp: 'desc' },
    });
  }

  /**
   * Find failed actions (for security monitoring)
   */
  async findFailedActions(): Promise<AuditLog[]> {
    return await this.prisma.auditLog.findMany({
      where: { success: false },
      orderBy: { timestamp: 'desc' },
      take: 100,
    });
  }

  /**
   * Find security-related actions
   */
  async findSecurityActions(): Promise<AuditLog[]> {
    return await this.prisma.auditLog.findMany({
      where: {
        action: {
          in: [
            AuditAction.SECURITY_BREACH_DETECTED,
            AuditAction.SUSPICIOUS_ACTIVITY,
            AuditAction.ACCESS_DENIED,
            AuditAction.PASSWORD_RESET,
            AuditAction.MFA_ENABLED,
          ],
        },
      },
      orderBy: { timestamp: 'desc' },
      take: 100,
    });
  }

  /**
   * Find data rights actions (GDPR compliance)
   */
  async findDataRightsActions(): Promise<AuditLog[]> {
    return await this.prisma.auditLog.findMany({
      where: {
        action: {
          in: [
            AuditAction.DATA_ACCESS_REQUEST,
            AuditAction.DATA_EXPORT_REQUEST,
            AuditAction.DATA_DELETION_REQUEST,
            AuditAction.DATA_EXPORTED,
            AuditAction.DATA_DELETED,
          ],
        },
      },
      orderBy: { timestamp: 'desc' },
    });
  }

  /**
   * Search audit logs with advanced filters
   */
  async search(params: {
    userId?: string;
    action?: AuditAction;
    resourceType?: string;
    startDate?: Date;
    endDate?: Date;
    actorId?: string;
    success?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<AuditLog[]> {
    const { limit = 100, offset = 0, ...filters } = params;

    const where: Prisma.AuditLogWhereInput = {
      ...(filters.userId && { userId: filters.userId }),
      ...(filters.action && { action: filters.action }),
      ...(filters.resourceType && { resourceType: filters.resourceType }),
      ...(filters.actorId && { actorId: filters.actorId }),
      ...(filters.success !== undefined && { success: filters.success }),
      ...(filters.startDate &&
        filters.endDate && {
          timestamp: {
            gte: filters.startDate,
            lte: filters.endDate,
          },
        }),
    };

    return await this.prisma.auditLog.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit,
      skip: offset,
    });
  }

  /**
   * Count audit logs matching criteria
   */
  async count(where?: Prisma.AuditLogWhereInput): Promise<number> {
    return await this.prisma.auditLog.count({ where });
  }

  /**
   * Get audit statistics for dashboard
   */
  async getStats(userId?: string): Promise<{
    total: number;
    failed: number;
    securityEvents: number;
    dataRightsRequests: number;
  }> {
    const baseWhere = userId ? { userId } : {};

    const [total, failed, securityEvents, dataRightsRequests] =
      await Promise.all([
        this.prisma.auditLog.count({ where: baseWhere }),
        this.prisma.auditLog.count({
          where: { ...baseWhere, success: false },
        }),
        this.prisma.auditLog.count({
          where: {
            ...baseWhere,
            action: {
              in: [
                AuditAction.SECURITY_BREACH_DETECTED,
                AuditAction.SUSPICIOUS_ACTIVITY,
                AuditAction.ACCESS_DENIED,
              ],
            },
          },
        }),
        this.prisma.auditLog.count({
          where: {
            ...baseWhere,
            action: {
              in: [
                AuditAction.DATA_ACCESS_REQUEST,
                AuditAction.DATA_EXPORT_REQUEST,
                AuditAction.DATA_DELETION_REQUEST,
              ],
            },
          },
        }),
      ]);

    return { total, failed, securityEvents, dataRightsRequests };
  }
}
