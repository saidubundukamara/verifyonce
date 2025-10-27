import crypto from 'crypto';

/**
 * EncryptionService
 *
 * Handles all encryption/decryption operations for the platform.
 * Uses AES-256-GCM for authenticated encryption.
 * Business logic layer - no database access.
 */
export class EncryptionService {
  private algorithm = 'aes-256-gcm';
  private keyLength = 32; // 256 bits
  private ivLength = 16; // 128 bits

  /**
   * Encrypt data with AES-256-GCM
   * Returns: { encrypted, iv, tag, key }
   *
   * @param data - Plain text data to encrypt
   * @returns Encrypted data with IV, auth tag, and encryption key
   */
  encryptData(data: string): {
    encrypted: string;
    iv: string;
    tag: string;
    key: string;
  } {
    // Generate random encryption key for this data
    const key = crypto.randomBytes(this.keyLength);
    const iv = crypto.randomBytes(this.ivLength);

    const cipher = crypto.createCipheriv(this.algorithm, key, iv) as crypto.CipherGCM;

    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const tag = cipher.getAuthTag();

    return {
      encrypted: encrypted,
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
      key: key.toString('hex'),
    };
  }

  /**
   * Decrypt data with AES-256-GCM
   *
   * @param encrypted - Encrypted data in hex format
   * @param iv - Initialization vector in hex format
   * @param tag - Authentication tag in hex format
   * @param key - Encryption key in hex format
   * @returns Decrypted plain text
   */
  decryptData(
    encrypted: string,
    iv: string,
    tag: string,
    key: string
  ): string {
    const decipher = crypto.createDecipheriv(
      this.algorithm,
      Buffer.from(key, 'hex'),
      Buffer.from(iv, 'hex')
    ) as crypto.DecipherGCM;

    decipher.setAuthTag(Buffer.from(tag, 'hex'));

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  /**
   * Hash data (one-way, for attestations)
   * Uses SHA-256 for cryptographic hashing
   *
   * @param data - Data to hash (will be JSON stringified)
   * @returns Hash in hex format with 0x prefix
   */
  hashData(data: any): string {
    const jsonString = JSON.stringify(data);
    const hash = crypto.createHash('sha256').update(jsonString).digest('hex');
    return `0x${hash}`;
  }

  /**
   * Generate nonce for attestation uniqueness
   * Returns a cryptographically secure random value
   *
   * @returns 32-byte nonce in hex format
   */
  generateNonce(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Encrypt PII (Personally Identifiable Information)
   * Specialized method for encrypting sensitive user data
   *
   * @param data - PII data as object
   * @returns Encrypted data with metadata
   */
  encryptPII(data: Record<string, any>): {
    encrypted: string;
    iv: string;
    tag: string;
    key: string;
    encryptedAt: Date;
  } {
    const jsonData = JSON.stringify(data);
    const { encrypted, iv, tag, key } = this.encryptData(jsonData);

    return {
      encrypted,
      iv,
      tag,
      key,
      encryptedAt: new Date(),
    };
  }

  /**
   * Decrypt PII and return as object
   *
   * @param encrypted - Encrypted PII data
   * @param iv - Initialization vector
   * @param tag - Authentication tag
   * @param key - Encryption key
   * @returns Decrypted PII data as object
   */
  decryptPII(
    encrypted: string,
    iv: string,
    tag: string,
    key: string
  ): Record<string, any> {
    const decrypted = this.decryptData(encrypted, iv, tag, key);
    return JSON.parse(decrypted);
  }

  /**
   * Generate a master encryption key
   * Should be stored securely in KMS (Key Management Service)
   *
   * @returns Master key in hex format
   */
  generateMasterKey(): string {
    return crypto.randomBytes(this.keyLength).toString('hex');
  }

  /**
   * Encrypt an encryption key with a master key
   * Used for key wrapping/unwrapping
   *
   * @param dataKey - The encryption key to wrap
   * @param masterKey - The master key for wrapping
   * @returns Wrapped key data
   */
  wrapKey(
    dataKey: string,
    masterKey: string
  ): { wrapped: string; iv: string; tag: string } {
    const iv = crypto.randomBytes(this.ivLength);
    const cipher = crypto.createCipheriv(
      this.algorithm,
      Buffer.from(masterKey, 'hex'),
      iv
    ) as crypto.CipherGCM;

    let wrapped = cipher.update(dataKey, 'hex', 'hex');
    wrapped += cipher.final('hex');

    const tag = cipher.getAuthTag();

    return {
      wrapped: wrapped,
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
    };
  }

  /**
   * Decrypt a wrapped encryption key
   *
   * @param wrapped - The wrapped key
   * @param iv - Initialization vector
   * @param tag - Authentication tag
   * @param masterKey - The master key for unwrapping
   * @returns Unwrapped encryption key
   */
  unwrapKey(
    wrapped: string,
    iv: string,
    tag: string,
    masterKey: string
  ): string {
    const decipher = crypto.createDecipheriv(
      this.algorithm,
      Buffer.from(masterKey, 'hex'),
      Buffer.from(iv, 'hex')
    ) as crypto.DecipherGCM;

    decipher.setAuthTag(Buffer.from(tag, 'hex'));

    let unwrapped = decipher.update(wrapped, 'hex', 'hex');
    unwrapped += decipher.final('hex');

    return unwrapped;
  }

  /**
   * Generate a cryptographically secure random ID
   *
   * @param bytes - Number of random bytes (default: 16)
   * @returns Random ID in hex format
   */
  generateSecureId(bytes: number = 16): string {
    return crypto.randomBytes(bytes).toString('hex');
  }

  /**
   * Hash a password using PBKDF2
   * Note: For production, consider using bcrypt or argon2 instead
   *
   * @param password - Plain text password
   * @param salt - Salt (if not provided, generates new one)
   * @returns Hashed password and salt
   */
  hashPassword(
    password: string,
    salt?: string
  ): { hash: string; salt: string } {
    const actualSalt =
      salt || crypto.randomBytes(16).toString('hex');
    const hash = crypto
      .pbkdf2Sync(password, actualSalt, 100000, 64, 'sha512')
      .toString('hex');

    return { hash, salt: actualSalt };
  }

  /**
   * Verify a password against a hash
   *
   * @param password - Plain text password to verify
   * @param hash - Stored password hash
   * @param salt - Password salt
   * @returns True if password matches
   */
  verifyPassword(password: string, hash: string, salt: string): boolean {
    const { hash: newHash } = this.hashPassword(password, salt);
    return hash === newHash;
  }
}
