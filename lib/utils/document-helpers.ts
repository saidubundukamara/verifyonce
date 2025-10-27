/**
 * Document Helpers
 *
 * Utility functions for document management
 */

import { DocumentType, DocumentCategory } from '@prisma/client';

/**
 * Map DocumentType to DocumentCategory
 *
 * Categories:
 * - IDENTITY_DOCUMENT: Government-issued IDs
 * - ADDRESS_PROOF: Utility bills, bank statements
 * - BIOMETRIC: Selfies, facial recognition
 * - SUPPORTING_DOCUMENT: Other verification documents
 */
export function getDocumentCategory(documentType: DocumentType): DocumentCategory {
  switch (documentType) {
    // Identity documents
    case DocumentType.PASSPORT:
    case DocumentType.DRIVERS_LICENSE:
    case DocumentType.NATIONAL_ID:
      return DocumentCategory.IDENTITY_DOCUMENT;

    // Address proof
    case DocumentType.UTILITY_BILL:
    case DocumentType.BANK_STATEMENT:
    case DocumentType.PROOF_OF_ADDRESS:
      return DocumentCategory.ADDRESS_PROOF;

    // Biometric
    case DocumentType.SELFIE:
      return DocumentCategory.BIOMETRIC;

    // Supporting documents
    case DocumentType.OTHER:
    default:
      return DocumentCategory.SUPPORTING_DOCUMENT;
  }
}

/**
 * Generate a user-friendly title for a document
 */
export function generateDocumentTitle(
  documentType: DocumentType,
  filename?: string
): string {
  const typeLabel = documentType
    .toLowerCase()
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  if (filename) {
    return `${typeLabel} - ${filename}`;
  }

  return typeLabel;
}

/**
 * Validate document type string
 */
export function isValidDocumentType(type: string): type is DocumentType {
  return Object.values(DocumentType).includes(type as DocumentType);
}

/**
 * Get allowed file extensions for a document type
 */
export function getAllowedExtensions(documentType: DocumentType): string[] {
  switch (documentType) {
    case DocumentType.SELFIE:
      return ['.jpg', '.jpeg', '.png', '.webp', '.heic'];

    case DocumentType.PASSPORT:
    case DocumentType.DRIVERS_LICENSE:
    case DocumentType.NATIONAL_ID:
      return ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.pdf'];

    case DocumentType.UTILITY_BILL:
    case DocumentType.BANK_STATEMENT:
    case DocumentType.PROOF_OF_ADDRESS:
      return ['.pdf', '.jpg', '.jpeg', '.png'];

    default:
      return ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];
  }
}

/**
 * Calculate retention period for document (7 years for KYC compliance)
 */
export function calculateRetentionDate(fromDate: Date = new Date()): Date {
  const retentionDate = new Date(fromDate);
  retentionDate.setFullYear(retentionDate.getFullYear() + 7);
  return retentionDate;
}
