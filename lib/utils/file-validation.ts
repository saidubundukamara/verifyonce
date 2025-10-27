/**
 * File Validation Utilities
 *
 * Validates uploaded files for:
 * - File type/MIME type
 * - File size limits
 * - Image dimensions (for photos)
 * - File integrity
 */

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  warnings?: string[];
  metadata?: FileMetadata;
}

export interface FileMetadata {
  filename: string;
  mimeType: string;
  size: number;
  extension: string;
  dimensions?: { width: number; height: number };
}

/**
 * Allowed MIME types for document uploads
 */
const ALLOWED_MIME_TYPES = {
  images: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
  ],
  documents: [
    'application/pdf',
  ],
};

const ALL_ALLOWED_TYPES = [
  ...ALLOWED_MIME_TYPES.images,
  ...ALLOWED_MIME_TYPES.documents,
];

/**
 * File size limits (in bytes)
 */
const SIZE_LIMITS = {
  MIN: 1024, // 1 KB minimum
  MAX: 10 * 1024 * 1024, // 10 MB maximum
  RECOMMENDED_MAX: 5 * 1024 * 1024, // 5 MB recommended
};

/**
 * Image dimension requirements
 */
const IMAGE_REQUIREMENTS = {
  MIN_WIDTH: 300,
  MIN_HEIGHT: 300,
  MIN_PIXELS: 300 * 300, // At least 0.09 megapixels
  RECOMMENDED_MIN_WIDTH: 800,
  RECOMMENDED_MIN_HEIGHT: 600,
};

/**
 * Validate uploaded file
 */
export async function validateFile(
  file: File,
  options?: {
    allowedTypes?: string[];
    maxSize?: number;
    requireImage?: boolean;
  }
): Promise<FileValidationResult> {
  const warnings: string[] = [];

  // Extract file metadata
  const metadata: FileMetadata = {
    filename: file.name,
    mimeType: file.type,
    size: file.size,
    extension: getFileExtension(file.name),
  };

  // Check file type
  const allowedTypes = options?.allowedTypes || ALL_ALLOWED_TYPES;
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`,
      metadata,
    };
  }

  // Check file size (minimum)
  if (file.size < SIZE_LIMITS.MIN) {
    return {
      valid: false,
      error: `File too small. Minimum size: ${formatBytes(SIZE_LIMITS.MIN)}`,
      metadata,
    };
  }

  // Check file size (maximum)
  const maxSize = options?.maxSize || SIZE_LIMITS.MAX;
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File too large. Maximum size: ${formatBytes(maxSize)}`,
      metadata,
    };
  }

  // Warn if file is larger than recommended
  if (file.size > SIZE_LIMITS.RECOMMENDED_MAX) {
    warnings.push(
      `File is large (${formatBytes(file.size)}). Consider compressing to improve upload speed.`
    );
  }

  // Validate image dimensions if it's an image
  if (ALLOWED_MIME_TYPES.images.includes(file.type)) {
    const dimensions = await getImageDimensions(file);

    if (!dimensions) {
      return {
        valid: false,
        error: 'Failed to read image dimensions. File may be corrupted.',
        metadata,
      };
    }

    metadata.dimensions = dimensions;

    // Check minimum dimensions
    if (
      dimensions.width < IMAGE_REQUIREMENTS.MIN_WIDTH ||
      dimensions.height < IMAGE_REQUIREMENTS.MIN_HEIGHT
    ) {
      return {
        valid: false,
        error: `Image too small. Minimum dimensions: ${IMAGE_REQUIREMENTS.MIN_WIDTH}x${IMAGE_REQUIREMENTS.MIN_HEIGHT}px`,
        metadata,
      };
    }

    // Warn if dimensions are below recommended
    if (
      dimensions.width < IMAGE_REQUIREMENTS.RECOMMENDED_MIN_WIDTH ||
      dimensions.height < IMAGE_REQUIREMENTS.RECOMMENDED_MIN_HEIGHT
    ) {
      warnings.push(
        `Image resolution is low (${dimensions.width}x${dimensions.height}px). ` +
        `Recommended: ${IMAGE_REQUIREMENTS.RECOMMENDED_MIN_WIDTH}x${IMAGE_REQUIREMENTS.RECOMMENDED_MIN_HEIGHT}px or higher for better quality.`
      );
    }
  }

  // If requireImage is true, ensure it's an image
  if (options?.requireImage && !ALLOWED_MIME_TYPES.images.includes(file.type)) {
    return {
      valid: false,
      error: 'File must be an image',
      metadata,
    };
  }

  return {
    valid: true,
    warnings: warnings.length > 0 ? warnings : undefined,
    metadata,
  };
}

/**
 * Get image dimensions
 */
function getImageDimensions(
  file: File
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();

      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };

      img.onerror = () => {
        resolve(null);
      };

      img.src = e.target?.result as string;
    };

    reader.onerror = () => {
      resolve(null);
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Compress image if needed
 * Reduces file size while maintaining reasonable quality
 */
export async function compressImage(
  file: File,
  options?: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number; // 0-1
  }
): Promise<File> {
  const maxWidth = options?.maxWidth || 1920;
  const maxHeight = options?.maxHeight || 1920;
  const quality = options?.quality || 0.85;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.floor(width * ratio);
          height = Math.floor(height * ratio);
        }

        // Create canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress image'));
              return;
            }

            // Create new file from blob
            const compressedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now(),
            });

            resolve(compressedFile);
          },
          file.type,
          quality
        );
      };

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      img.src = e.target?.result as string;
    };

    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Convert file to base64
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix (e.g., "data:image/png;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };

    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Convert file to Buffer (for server-side processing)
 */
export function fileToBuffer(file: File): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const arrayBuffer = reader.result as ArrayBuffer;
      const buffer = Buffer.from(arrayBuffer);
      resolve(buffer);
    };

    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };

    reader.readAsArrayBuffer(file);
  });
}

/**
 * Get file extension
 */
function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

/**
 * Format bytes to human-readable string
 */
export function formatBytes(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Validate multiple files
 */
export async function validateFiles(
  files: File[],
  options?: {
    allowedTypes?: string[];
    maxSize?: number;
    maxFiles?: number;
    requireImage?: boolean;
  }
): Promise<{
  valid: boolean;
  results: FileValidationResult[];
  errors: string[];
}> {
  const errors: string[] = [];

  // Check number of files
  if (options?.maxFiles && files.length > options.maxFiles) {
    errors.push(`Too many files. Maximum: ${options.maxFiles}`);
    return { valid: false, results: [], errors };
  }

  // Validate each file
  const results = await Promise.all(
    files.map(file => validateFile(file, options))
  );

  // Collect errors
  for (const result of results) {
    if (!result.valid && result.error) {
      errors.push(`${result.metadata?.filename}: ${result.error}`);
    }
  }

  return {
    valid: errors.length === 0,
    results,
    errors,
  };
}
