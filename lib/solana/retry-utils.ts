/**
 * Retry Utilities for Solana Transactions
 *
 * Provides exponential backoff retry logic for network operations
 */

export interface RetryOptions {
  maxAttempts?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
  retryableErrors?: string[];
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxAttempts: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  retryableErrors: [
    'Transaction simulation failed',
    'Network request failed',
    'Timeout',
    'ECONNREFUSED',
    'ENOTFOUND',
    'ETIMEDOUT',
    '429', // Rate limit
    '503', // Service unavailable
    '504', // Gateway timeout
  ],
};

/**
 * Sleep for a specified duration
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Check if an error is retryable based on error message
 */
function isRetryableError(error: any, retryableErrors: string[]): boolean {
  const errorMessage = error.message || error.toString();
  return retryableErrors.some((pattern) => errorMessage.includes(pattern));
}

/**
 * Retry a function with exponential backoff
 *
 * @param fn - The async function to retry
 * @param options - Retry configuration options
 * @returns The result of the function if successful
 * @throws The last error if all retries fail
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const config = { ...DEFAULT_OPTIONS, ...options };
  let lastError: any;
  let delay = config.initialDelayMs;

  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      // Don't retry if this isn't a retryable error
      if (!isRetryableError(error, config.retryableErrors)) {
        console.log(`❌ Non-retryable error encountered: ${error.message}`);
        throw error;
      }

      // Don't retry on last attempt
      if (attempt === config.maxAttempts) {
        console.log(`❌ All ${config.maxAttempts} retry attempts failed`);
        break;
      }

      console.log(`⚠️  Attempt ${attempt}/${config.maxAttempts} failed: ${error.message}`);
      console.log(`   Retrying in ${delay}ms...`);

      await sleep(delay);

      // Increase delay for next attempt (exponential backoff)
      delay = Math.min(delay * config.backoffMultiplier, config.maxDelayMs);
    }
  }

  throw lastError;
}

/**
 * Enhanced error wrapper with better error messages
 */
export function enhanceError(error: any, context: string): Error {
  const enhanced = new Error(`${context}: ${error.message}`);
  enhanced.stack = error.stack;
  (enhanced as any).cause = error;
  (enhanced as any).context = error.context;
  return enhanced;
}
