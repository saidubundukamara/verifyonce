import { Connection, Keypair, PublicKey, clusterApiUrl } from '@solana/web3.js';
import {
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createKeyPairSignerFromBytes,
  type Address,
} from '@solana/kit';

/**
 * Solana network configuration
 */
export const SOLANA_NETWORK = (process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet') as 'devnet' | 'mainnet-beta' | 'testnet';

/**
 * Get RPC URL based on network
 */
export function getRpcUrl(): string {
  return process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl(SOLANA_NETWORK);
}

/**
 * Get WebSocket URL based on network
 */
export function getWsUrl(): string {
  const network = SOLANA_NETWORK;
  if (process.env.NEXT_PUBLIC_SOLANA_WS_URL) {
    return process.env.NEXT_PUBLIC_SOLANA_WS_URL;
  }

  // Default WebSocket URLs for Solana clusters
  const wsUrls: Record<string, string> = {
    'devnet': 'wss://api.devnet.solana.com',
    'mainnet-beta': 'wss://api.mainnet-beta.solana.com',
    'testnet': 'wss://api.testnet.solana.com',
  };

  return wsUrls[network] || wsUrls['devnet'];
}

// ============================================================================
// LEGACY API (web3.js v1) - for backward compatibility
// ============================================================================

/**
 * Solana RPC connection (legacy web3.js v1 API)
 */
export function getSolanaConnection(): Connection {
  const rpcUrl = getRpcUrl();
  return new Connection(rpcUrl, 'confirmed');
}

/**
 * Get the issuer keypair for signing attestations (server-side only)
 * Legacy web3.js v1 API
 */
export function getIssuerKeypair(): Keypair {
  if (typeof window !== 'undefined') {
    throw new Error('getIssuerKeypair can only be called on the server side');
  }

  const privateKey = process.env.SOLANA_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error('SOLANA_PRIVATE_KEY environment variable is not set');
  }

  try {
    const secretKey = Uint8Array.from(JSON.parse(privateKey));
    return Keypair.fromSecretKey(secretKey);
  } catch (error) {
    throw new Error('Invalid SOLANA_PRIVATE_KEY format');
  }
}

// ============================================================================
// MODERN API (@solana/kit v3) - for SAS integration
// ============================================================================

/**
 * Create Solana RPC client (modern @solana/kit v3 API)
 * Used for SAS attestation operations
 */
export function createRpcClient() {
  const rpcUrl = getRpcUrl();
  return createSolanaRpc(rpcUrl);
}

/**
 * Create Solana RPC subscriptions client (modern @solana/kit v3 API)
 * Used for real-time transaction updates
 */
export function createRpcSubscriptionsClient() {
  const wsUrl = getWsUrl();
  return createSolanaRpcSubscriptions(wsUrl);
}

/**
 * Get issuer keypair signer (modern @solana/kit v3 API)
 * Returns a keypair signer for use with @solana/kit transactions
 */
export async function getIssuerKeypairSigner() {
  if (typeof window !== 'undefined') {
    throw new Error('getIssuerKeypairSigner can only be called on the server side');
  }

  const privateKey = process.env.SOLANA_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error('SOLANA_PRIVATE_KEY environment variable is not set');
  }

  try {
    const secretKeyArray = JSON.parse(privateKey);
    const secretKey = Uint8Array.from(secretKeyArray);
    return await createKeyPairSignerFromBytes(secretKey);
  } catch (error) {
    throw new Error('Invalid SOLANA_PRIVATE_KEY format');
  }
}

/**
 * Get issuer public key as Address type (modern @solana/kit v3 API)
 */
export async function getIssuerAddress(): Promise<Address> {
  const keypairSigner = await getIssuerKeypairSigner();
  // The keypairSigner has an address property
  return keypairSigner.address;
}

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Validate Solana wallet address
 */
export function isValidSolanaAddress(address: string): boolean {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get SAS program configuration
 */
export const SAS_CONFIG = {
  programId: process.env.SAS_PROGRAM_ID,
  issuerDid: process.env.SAS_ISSUER_DID,
};
