import {
  PrismaClient,
  DataSubjectRequest,
  Prisma,
  DataSubjectRequestType,
  RequestStatus,
} from '@prisma/client';

/**
 * DataSubjectRequestRepository
 *
 * Handles all database operations for Data Subject Requests.
 * GDPR Articles 15-22: Access, Rectification, Erasure, etc.
 */
export class DataSubjectRequestRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new data subject request
   */
  async create(
    data: Prisma.DataSubjectRequestCreateInput
  ): Promise<DataSubjectRequest> {
    return await this.prisma.dataSubjectRequest.create({ data });
  }

  /**
   * Find request by ID
   */
  async findById(id: string): Promise<DataSubjectRequest | null> {
    return await this.prisma.dataSubjectRequest.findUnique({
      where: { id },
      include: {
        user: true,
      },
    });
  }

  /**
   * Find all requests for a user
   */
  async findByUserId(userId: string): Promise<DataSubjectRequest[]> {
    return await this.prisma.dataSubjectRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
    });
  }

  /**
   * Find pending requests
   */
  async findPending(): Promise<DataSubjectRequest[]> {
    return await this.prisma.dataSubjectRequest.findMany({
      where: {
        status: RequestStatus.PENDING,
      },
      orderBy: { requestedAt: 'asc' },
    });
  }

  /**
   * Find requests approaching deadline (within 7 days)
   */
  async findApproachingDeadline(): Promise<DataSubjectRequest[]> {
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    return await this.prisma.dataSubjectRequest.findMany({
      where: {
        deadline: { lte: sevenDaysFromNow },
        status: { not: RequestStatus.COMPLETED },
      },
      orderBy: { deadline: 'asc' },
    });
  }

  /**
   * Find overdue requests (past deadline)
   */
  async findOverdue(): Promise<DataSubjectRequest[]> {
    const now = new Date();
    return await this.prisma.dataSubjectRequest.findMany({
      where: {
        deadline: { lt: now },
        status: { not: RequestStatus.COMPLETED },
      },
      orderBy: { deadline: 'asc' },
    });
  }

  /**
   * Update request status
   */
  async updateStatus(
    id: string,
    status: RequestStatus,
    statusMessage?: string
  ): Promise<DataSubjectRequest> {
    return await this.prisma.dataSubjectRequest.update({
      where: { id },
      data: {
        status,
        statusMessage,
      },
    });
  }

  /**
   * Assign request to staff member
   */
  async assign(id: string, assignedTo: string): Promise<DataSubjectRequest> {
    return await this.prisma.dataSubjectRequest.update({
      where: { id },
      data: {
        assignedTo,
        status: RequestStatus.IN_REVIEW,
      },
    });
  }

  /**
   * Mark request as verified
   */
  async markVerified(
    id: string,
    verificationMethod: string
  ): Promise<DataSubjectRequest> {
    return await this.prisma.dataSubjectRequest.update({
      where: { id },
      data: {
        verified: true,
        verifiedAt: new Date(),
        verificationMethod,
        status: RequestStatus.VERIFIED,
      },
    });
  }

  /**
   * Complete request
   */
  async complete(
    id: string,
    processedBy: string,
    responseMethod: string
  ): Promise<DataSubjectRequest> {
    return await this.prisma.dataSubjectRequest.update({
      where: { id },
      data: {
        status: RequestStatus.COMPLETED,
        processedBy,
        processedAt: new Date(),
        completedAt: new Date(),
        responseSentAt: new Date(),
        responseMethod,
      },
    });
  }

  /**
   * Reject request
   */
  async reject(
    id: string,
    statusMessage: string
  ): Promise<DataSubjectRequest> {
    return await this.prisma.dataSubjectRequest.update({
      where: { id },
      data: {
        status: RequestStatus.REJECTED,
        statusMessage,
        completedAt: new Date(),
      },
    });
  }

  /**
   * Find requests by type
   */
  async findByType(
    requestType: DataSubjectRequestType
  ): Promise<DataSubjectRequest[]> {
    return await this.prisma.dataSubjectRequest.findMany({
      where: { requestType },
      orderBy: { requestedAt: 'desc' },
    });
  }

  /**
   * Count requests by status
   */
  async countByStatus(status: RequestStatus): Promise<number> {
    return await this.prisma.dataSubjectRequest.count({
      where: { status },
    });
  }
}
