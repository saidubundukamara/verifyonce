import { Connection, Keypair, PublicKey, clusterApiUrl } from '@solana/web3.js';

/**
 * Solana network configuration
 */
export const SOLANA_NETWORK = (process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet') as 'devnet' | 'mainnet-beta' | 'testnet';

/**
 * Solana RPC connection
 */
export function getSolanaConnection(): Connection {
  const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl(SOLANA_NETWORK);
  return new Connection(rpcUrl, 'confirmed');
}

/**
 * Get the issuer keypair for signing attestations (server-side only)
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
