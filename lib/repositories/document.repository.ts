import {
  PrismaClient,
  Document,
  Prisma,
  DocumentStatus,
} from '@prisma/client';

/**
 * DocumentRepository
 *
 * Handles all database operations for Documents.
 * All documents are encrypted before storage.
 */
export class DocumentRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new document
   */
  async create(data: Prisma.DocumentCreateInput): Promise<Document> {
    return await this.prisma.document.create({ data });
  }

  /**
   * Find document by ID
   */
  async findById(id: string): Promise<Document | null> {
    return await this.prisma.document.findUnique({
      where: { id },
      include: {
        user: true,
        verification: true,
      },
    });
  }

  /**
   * Find all documents for a user
   */
  async findByUserId(userId: string): Promise<Document[]> {
    return await this.prisma.document.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Find all documents for a verification
   */
  async findByVerificationId(verificationId: string): Promise<Document[]> {
    return await this.prisma.document.findMany({
      where: { verificationId },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Update document
   */
  async update(
    id: string,
    data: Prisma.DocumentUpdateInput
  ): Promise<Document> {
    return await this.prisma.document.update({
      where: { id },
      data,
    });
  }

  /**
   * Update document status
   */
  async updateStatus(
    id: string,
    status: DocumentStatus
  ): Promise<Document> {
    return await this.prisma.document.update({
      where: { id },
      data: { status },
    });
  }

  /**
   * Mark document as verified
   */
  async markVerified(id: string, verifiedBy: string): Promise<Document> {
    return await this.prisma.document.update({
      where: { id },
      data: {
        status: DocumentStatus.VERIFIED,
        verifiedAt: new Date(),
        verifiedBy,
      },
    });
  }

  /**
   * Schedule document for deletion
   */
  async scheduleForDeletion(id: string, deleteAt: Date): Promise<Document> {
    return await this.prisma.document.update({
      where: { id },
      data: { deleteAt },
    });
  }

  /**
   * Find documents scheduled for deletion
   */
  async findScheduledForDeletion(): Promise<Document[]> {
    const now = new Date();
    return await this.prisma.document.findMany({
      where: {
        deleteAt: {
          lte: now,
          not: null,
        },
        status: { not: DocumentStatus.DELETED },
      },
    });
  }

  /**
   * Soft delete document
   */
  async softDelete(id: string): Promise<Document> {
    return await this.prisma.document.update({
      where: { id },
      data: {
        status: DocumentStatus.DELETED,
      },
    });
  }

  /**
   * Hard delete document
   */
  async delete(id: string): Promise<void> {
    await this.prisma.document.delete({ where: { id } });
  }

  /**
   * Find expired documents
   */
  async findExpired(): Promise<Document[]> {
    const now = new Date();
    return await this.prisma.document.findMany({
      where: {
        expiresAt: {
          lte: now,
          not: null,
        },
        status: { not: DocumentStatus.EXPIRED },
      },
    });
  }
}
