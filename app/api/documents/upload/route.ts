import { NextRequest } from 'next/server';
import {
  withAuth,
  createSuccessResponse,
  createErrorResponse,
  getClientIp,
  getUserAgent,
} from '@/lib/middleware/auth';
import { DocumentRepository } from '@/lib/repositories/document.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { StorageService } from '@/lib/services/storage.service';
import { EncryptionService } from '@/lib/services/encryption.service';
import { AuditService } from '@/lib/services/audit.service';
import prisma from '@/lib/prisma';

/**
 * POST /api/documents/upload
 *
 * Upload document for verification.
 * Accepts multipart/form-data with:
 * - file: The document file
 * - documentType: Type of document (GOVERNMENT_ID, SELFIE, etc.)
 *
 * Protected route - requires authentication
 */
export const POST = withAuth(async (request: NextRequest, { userId }) => {
  try {
    // Parse multipart form data
    const formData = await request.formData();

    const file = formData.get('file') as File;
    const documentType = formData.get('documentType') as string;

    // Validate required fields
    if (!file) {
      return createErrorResponse('File is required', 400);
    }

    if (!documentType) {
      return createErrorResponse('Document type is required', 400);
    }

    // Validate document type
    const validTypes = [
      'GOVERNMENT_ID',
      'PASSPORT',
      'DRIVERS_LICENSE',
      'NATIONAL_ID',
      'SELFIE',
      'PROOF_OF_ADDRESS',
    ];

    if (!validTypes.includes(documentType)) {
      return createErrorResponse(
        `Invalid document type. Must be one of: ${validTypes.join(', ')}`,
        400
      );
    }

    // Validate file size (10 MB max)
    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return createErrorResponse('File too large. Maximum size: 10 MB', 400);
    }

    // Validate file type
    const allowedMimeTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/heic',
      'application/pdf',
    ];

    if (!allowedMimeTypes.includes(file.type)) {
      return createErrorResponse(
        `Invalid file type. Allowed types: ${allowedMimeTypes.join(', ')}`,
        400
      );
    }

    // IMPORTANT: userId from withAuth is the Privy user ID, not the database user ID
    // Resolve database user ID first
    const user = await prisma.user.findUnique({
      where: { privyUserId: userId },
      select: { id: true },
    });

    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Initialize services
    const documentRepository = new DocumentRepository(prisma);
    const auditLogRepository = new AuditLogRepository(prisma);
    const encryptionService = new EncryptionService();
    const auditService = new AuditService(auditLogRepository);
    const storageService = new StorageService(
      encryptionService,
      documentRepository,
      auditService
    );

    // Store document using database user ID
    const document = await storageService.storeDocument(
      {
        userId: user.id,
        documentType,
        fileData: buffer,
        filename: file.name,
        mimeType: file.type,
        fileSize: file.size,
        metadata: {
          uploadedFromIp: getClientIp(request),
          uploadedFromUserAgent: getUserAgent(request),
        },
      },
      getClientIp(request),
      getUserAgent(request)
    );

    return createSuccessResponse({
      document: {
        id: document.id,
        documentType: document.documentType,
        title: document.title,
        fileSize: document.fileSize,
        createdAt: document.createdAt,
      },
      message: 'Document uploaded successfully',
    });
  } catch (error) {
    console.error('Document upload error:', error);
    return createErrorResponse('Failed to upload document', 500);
  }
});

/**
 * GET /api/documents/upload
 *
 * Not supported - use POST to upload documents
 */
export async function GET() {
  return createErrorResponse('Method not allowed. Use POST to upload documents.', 405);
}
