/**
 * Storage Service
 *
 * Abstraction layer for file storage.
 * Currently stores encrypted documents in database.
 * Future: Migrate to Arweave for permanent, decentralized storage.
 *
 * Benefits of abstraction:
 * - Easy to swap storage providers
 * - Consistent interface across codebase
 * - Centralized encryption/decryption
 */

import { EncryptionService } from './encryption.service';
import { DocumentRepository } from '@/lib/repositories/document.repository';
import { AuditService } from './audit.service';
import { Document, DocumentType } from '@prisma/client';
import {
  getDocumentCategory,
  generateDocumentTitle,
  calculateRetentionDate
} from '@/lib/utils/document-helpers';

export interface StoreDocumentRequest {
  userId: string;
  documentType: string;
  fileData: Buffer;
  filename: string;
  mimeType: string;
  fileSize: number;
  metadata?: Record<string, any>;
}

export interface RetrieveDocumentRequest {
  documentId: string;
  userId: string; // Required for authorization
}

export interface StorageMetadata {
  storageProvider: 'database' | 'arweave' | 'ipfs';
  encrypted: boolean;
  encryptionMethod?: string;
  size: number;
  checksum: string;
}

export class StorageService {
  constructor(
    private encryptionService: EncryptionService,
    private documentRepository: DocumentRepository,
    private auditService: AuditService
  ) {}

  /**
   * Store document with encryption
   */
  async storeDocument(
    request: StoreDocumentRequest,
    ipAddress?: string,
    userAgent?: string
  ): Promise<Document> {
    // Validate document type
    const documentType = request.documentType as DocumentType;

    // Encrypt file data
    const encrypted = this.encryptionService.encryptData(
      request.fileData.toString('base64')
    );

    // Get master encryption key from environment
    const masterKey = process.env.ENCRYPTION_KEY;
    if (!masterKey) {
      throw new Error('ENCRYPTION_KEY environment variable not set');
    }

    // Wrap (encrypt) the encryption key with the master key for secure storage
    const wrappedKey = this.encryptionService.wrapKey(
      encrypted.key,
      masterKey
    );

    // Combine wrapped key components into a single string for storage
    // Format: wrapped:iv:tag (all hex encoded)
    const encryptionKeyEncrypted = `${wrappedKey.wrapped}:${wrappedKey.iv}:${wrappedKey.tag}`;

    // Determine document category from type
    const documentCategory = getDocumentCategory(documentType);

    // Generate user-friendly title
    const title = generateDocumentTitle(documentType, request.filename);

    // Calculate retention date (7 years for KYC compliance)
    const retainUntil = calculateRetentionDate();

    // Store in database with all required fields
    const document = await this.documentRepository.create({
      user: {
        connect: { id: request.userId }
      },
      documentType: documentType,
      documentCategory: documentCategory,
      title: title,
      filename: request.filename,
      mimeType: request.mimeType,
      fileSize: request.fileSize,
      storageProvider: 'DATABASE', // Current implementation
      encryptedData: encrypted.encrypted,
      encryptionKeyEncrypted: encryptionKeyEncrypted, // Wrapped key (secure)
      encryptionKey: null, // DEPRECATED: No longer storing plaintext key
      encryptionIv: encrypted.iv,
      encryptionTag: encrypted.tag,
      uploadedAt: new Date(),
      retainUntil: retainUntil,
      metadata: request.metadata || {},
      // Optional fields for future Arweave/IPFS migration
      arweaveUrl: null,
      ipfsHash: null,
      fileHash: null,
    });

    // Log document upload
    await this.auditService.log({
      userId: request.userId,
      action: 'DOCUMENT_UPLOADED' as any,
      resourceType: 'document',
      resourceId: document.id,
      description: 'Document uploaded for verification',
      metadata: {
        documentType: request.documentType,
        documentCategory: documentCategory,
        filename: request.filename,
        size: request.fileSize,
      },
      ipAddress,
      userAgent,
    });

    return document;
  }

  /**
   * Retrieve document with decryption
   */
  async retrieveDocument(
    request: RetrieveDocumentRequest,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{
    document: Document;
    data: Buffer;
  }> {
    // Fetch document
    const document = await this.documentRepository.findById(request.documentId);

    if (!document) {
      throw new Error('Document not found');
    }

    // Authorization check
    if (document.userId !== request.userId) {
      throw new Error('Unauthorized: You do not own this document');
    }

    // Get master encryption key from environment
    const masterKey = process.env.ENCRYPTION_KEY;
    if (!masterKey) {
      throw new Error('ENCRYPTION_KEY environment variable not set');
    }

    // Unwrap (decrypt) the encryption key using the master key
    // Parse the wrapped key format: wrapped:iv:tag
    const [wrapped, wrapIv, wrapTag] = document.encryptionKeyEncrypted.split(':');

    if (!wrapped || !wrapIv || !wrapTag) {
      throw new Error('Invalid encryptionKeyEncrypted format');
    }

    const unwrappedKey = this.encryptionService.unwrapKey(
      wrapped,
      wrapIv,
      wrapTag,
      masterKey
    );

    // Decrypt data using the unwrapped key
    const decrypted = this.encryptionService.decryptData(
      document.encryptedData || '',
      document.encryptionIv,
      document.encryptionTag,
      unwrappedKey
    );

    // Convert back to buffer
    const data = Buffer.from(decrypted, 'base64');

    // Log document access
    await this.auditService.log({
      userId: request.userId,
      action: 'DOCUMENT_ACCESSED' as any,
      resourceType: 'document',
      resourceId: document.id,
      description: 'Document accessed for verification',
      metadata: {
        documentType: document.documentType,
      },
      ipAddress,
      userAgent,
    });

    return { document, data };
  }

  /**
   * Delete document
   * Marks document for deletion (soft delete)
   */
  async deleteDocument(
    documentId: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    // Fetch document
    const document = await this.documentRepository.findById(documentId);

    if (!document) {
      throw new Error('Document not found');
    }

    // Authorization check
    if (document.userId !== userId) {
      throw new Error('Unauthorized: You do not own this document');
    }

    // Soft delete
    await this.documentRepository.softDelete(documentId);

    // Log deletion
    await this.auditService.log({
      userId,
      action: 'DOCUMENT_DELETED' as any,
      resourceType: 'document',
      resourceId: documentId,
      description: 'Document deleted by user',
      metadata: {
        documentType: document.documentType,
      },
      ipAddress,
      userAgent,
    });
  }

  /**
   * Get document metadata without decrypting
   */
  async getDocumentMetadata(documentId: string, userId: string): Promise<{
    id: string;
    documentType: string;
    filename: string;
    mimeType: string;
    fileSize: number;
    uploadedAt: Date;
    storageProvider: string;
  }> {
    const document = await this.documentRepository.findById(documentId);

    if (!document) {
      throw new Error('Document not found');
    }

    // Authorization check
    if (document.userId !== userId) {
      throw new Error('Unauthorized');
    }

    return {
      id: document.id,
      documentType: document.documentType,
      filename: document.filename,
      mimeType: document.mimeType,
      fileSize: document.fileSize,
      uploadedAt: document.uploadedAt,
      storageProvider: document.storageProvider,
    };
  }

  /**
   * List user's documents
   */
  async listUserDocuments(userId: string): Promise<Array<{
    id: string;
    documentType: string;
    filename: string;
    uploadedAt: Date;
    isExpired: boolean;
  }>> {
    const documents = await this.documentRepository.findByUserId(userId);

    return documents.map(doc => ({
      id: doc.id,
      documentType: doc.documentType,
      filename: doc.filename,
      uploadedAt: doc.uploadedAt,
      isExpired: doc.retainUntil ? new Date() > doc.retainUntil : false,
    }));
  }

  /**
   * Migrate document to Arweave (future enhancement)
   */
  async migrateToArweave(documentId: string): Promise<{
    arweaveUrl: string;
    transactionId: string;
  }> {
    // TODO: Implement Arweave upload
    // 1. Retrieve document from database
    // 2. Upload to Arweave
    // 3. Update document record with Arweave URL
    // 4. Optionally delete from database to save space

    throw new Error('Arweave migration not implemented yet');
  }

  /**
   * Calculate storage cost
   * Useful for cost tracking and optimization decisions
   */
  async getStorageCost(userId: string): Promise<{
    totalDocuments: number;
    totalSize: number; // bytes
    estimatedCost: number; // USD per month
    provider: string;
  }> {
    const documents = await this.documentRepository.findByUserId(userId);

    const totalSize = documents.reduce((sum, doc) => sum + doc.fileSize, 0);

    // Current: Database storage (included in hosting cost)
    // Future: Calculate Arweave cost based on size

    return {
      totalDocuments: documents.length,
      totalSize,
      estimatedCost: 0, // Free with database storage
      provider: 'database',
    };
  }
}
