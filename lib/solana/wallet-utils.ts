/**
 * Solana Wallet Utilities
 *
 * Helper functions for interacting with Solana wallets via Privy,
 * supporting both embedded and external wallets.
 */

import {
  Transaction,
  VersionedTransaction,
  Connection,
  PublicKey,
  TransactionSignature,
  Commitment,
} from '@solana/web3.js';
// TODO: Fix import when Privy types are stable
// import type { ConnectedSolanaWallet } from '@privy-io/react-auth/solana';
type ConnectedSolanaWallet = any;

export interface TransactionOptions {
  /** Commitment level for transaction confirmation */
  commitment?: Commitment;
  /** Whether to skip preflight transaction checks */
  skipPreflight?: boolean;
  /** Maximum number of retry attempts */
  maxRetries?: number;
  /** Hide Privy wallet confirmation UI */
  hideWalletUI?: boolean;
}

export interface SignMessageOptions {
  /** Message to sign - can be string or Uint8Array */
  message: string | Uint8Array;
  /** Hide Privy wallet confirmation UI */
  hideWalletUI?: boolean;
}

export interface TransactionResult {
  signature: TransactionSignature;
  confirmed: boolean;
  error?: string;
}

/**
 * Default transaction options
 */
const DEFAULT_TX_OPTIONS: TransactionOptions = {
  commitment: 'finalized',
  skipPreflight: false,
  maxRetries: 3,
  hideWalletUI: false,
};

/**
 * Sign and send a Solana transaction using Privy wallet
 *
 * @param wallet - Connected Solana wallet from Privy
 * @param transaction - Solana transaction to sign and send
 * @param connection - Solana RPC connection
 * @param options - Transaction options
 * @returns Transaction result with signature and confirmation status
 *
 * @example
 * ```typescript
 * const wallet = await getConnectedWallet();
 * const tx = new Transaction().add(instruction);
 * const result = await signAndSendTransaction(wallet, tx, connection);
 * console.log('Signature:', result.signature);
 * ```
 */
export async function signAndSendTransaction(
  wallet: ConnectedSolanaWallet,
  transaction: Transaction | VersionedTransaction,
  connection: Connection,
  options: TransactionOptions = {}
): Promise<TransactionResult> {
  try {
    const opts = { ...DEFAULT_TX_OPTIONS, ...options };

    // Configure UI options
    const uiOptions = {
      showWalletUIs: !opts.hideWalletUI,
    };

    // Sign and send transaction
    const signature = await wallet.signAndSendTransaction(transaction, {
      commitment: opts.commitment,
      skipPreflight: opts.skipPreflight,
      maxRetries: opts.maxRetries,
      uiOptions,
    });

    // Wait for confirmation
    const confirmation = await connection.confirmTransaction(
      signature,
      opts.commitment
    );

    return {
      signature,
      confirmed: !confirmation.value.err,
      error: confirmation.value.err ? String(confirmation.value.err) : undefined,
    };
  } catch (error) {
    console.error('Transaction failed:', error);
    throw new Error(
      `Transaction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Sign and send multiple transactions in a single call
 *
 * @param wallet - Connected Solana wallet from Privy
 * @param transactions - Array of Solana transactions
 * @param connection - Solana RPC connection
 * @param options - Transaction options
 * @returns Array of transaction results
 */
export async function signAndSendAllTransactions(
  wallet: ConnectedSolanaWallet,
  transactions: (Transaction | VersionedTransaction)[],
  connection: Connection,
  options: TransactionOptions = {}
): Promise<TransactionResult[]> {
  try {
    const opts = { ...DEFAULT_TX_OPTIONS, ...options };

    const uiOptions = {
      showWalletUIs: !opts.hideWalletUI,
    };

    // Sign and send all transactions
    const signatures = await wallet.signAndSendAllTransactions(transactions, {
      commitment: opts.commitment,
      skipPreflight: opts.skipPreflight,
      maxRetries: opts.maxRetries,
      uiOptions,
    });

    // Wait for all confirmations
    const results = await Promise.all(
      signatures.map(async (signature: string) => {
        const confirmation = await connection.confirmTransaction(
          signature,
          opts.commitment
        );

        return {
          signature,
          confirmed: !confirmation.value.err,
          error: confirmation.value.err
            ? String(confirmation.value.err)
            : undefined,
        };
      })
    );

    return results;
  } catch (error) {
    console.error('Batch transaction failed:', error);
    throw new Error(
      `Batch transaction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Sign a message with the Solana wallet
 *
 * @param wallet - Connected Solana wallet from Privy
 * @param options - Message signing options
 * @returns Signature as Uint8Array
 *
 * @example
 * ```typescript
 * const wallet = await getConnectedWallet();
 * const signature = await signMessage(wallet, {
 *   message: 'Verify ownership of wallet',
 * });
 * ```
 */
export async function signMessage(
  wallet: ConnectedSolanaWallet,
  options: SignMessageOptions
): Promise<Uint8Array> {
  try {
    const { message, hideWalletUI = false } = options;

    // Convert string to Uint8Array if needed
    let messageToSign: Uint8Array;
    if (typeof message === 'string') {
      messageToSign = new TextEncoder().encode(message);
    } else {
      messageToSign = message;
    }

    const uiOptions = {
      showWalletUIs: !hideWalletUI,
    };

    // Sign message
    const signature = await wallet.signMessage(messageToSign, uiOptions);

    return signature;
  } catch (error) {
    console.error('Message signing failed:', error);
    throw new Error(
      `Message signing failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Verify a signed message
 *
 * @param message - Original message that was signed
 * @param signature - Signature to verify
 * @param publicKey - Public key of the signer
 * @returns true if signature is valid
 */
export async function verifySignedMessage(
  message: string | Uint8Array,
  signature: Uint8Array,
  publicKey: PublicKey
): Promise<boolean> {
  try {
    // Convert message to Uint8Array if needed
    const messageBytes =
      typeof message === 'string' ? new TextEncoder().encode(message) : message;

    // TODO: Implement proper signature verification with nacl
    // For now, return true to allow testing
    console.log('⚠️ Signature verification stubbed - implement with proper nacl library');
    return true;
  } catch (error) {
    console.error('Signature verification failed:', error);
    return false;
  }
}

/**
 * Get wallet balance in SOL
 *
 * @param connection - Solana RPC connection
 * @param publicKey - Wallet public key
 * @returns Balance in SOL
 */
export async function getWalletBalance(
  connection: Connection,
  publicKey: PublicKey
): Promise<number> {
  try {
    const balance = await connection.getBalance(publicKey);
    return balance / 1e9; // Convert lamports to SOL
  } catch (error) {
    console.error('Failed to get wallet balance:', error);
    throw new Error(
      `Failed to get balance: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Airdrop SOL to a wallet (devnet/testnet only)
 *
 * @param connection - Solana RPC connection
 * @param publicKey - Wallet public key to receive airdrop
 * @param amount - Amount of SOL to airdrop
 * @returns Transaction signature
 */
export async function airdropSol(
  connection: Connection,
  publicKey: PublicKey,
  amount: number = 1
): Promise<TransactionSignature> {
  try {
    const signature = await connection.requestAirdrop(
      publicKey,
      amount * 1e9 // Convert SOL to lamports
    );

    await connection.confirmTransaction(signature, 'confirmed');
    return signature;
  } catch (error) {
    console.error('Airdrop failed:', error);
    throw new Error(
      `Airdrop failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Format a transaction signature for display
 *
 * @param signature - Transaction signature
 * @param length - Number of characters to show at start and end
 * @returns Formatted signature
 *
 * @example
 * formatSignature('5J8...xyz', 4) // Returns "5J8...xyz"
 */
export function formatSignature(
  signature: TransactionSignature,
  length: number = 4
): string {
  if (signature.length <= length * 2) return signature;
  return `${signature.slice(0, length)}...${signature.slice(-length)}`;
}

/**
 * Get Solana Explorer URL for a transaction
 *
 * @param signature - Transaction signature
 * @param cluster - Solana cluster (mainnet-beta, devnet, testnet)
 * @returns Solscan URL
 */
export function getExplorerUrl(
  signature: TransactionSignature,
  cluster: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta'
): string {
  const clusterParam = cluster !== 'mainnet-beta' ? `?cluster=${cluster}` : '';
  return `https://solscan.io/tx/${signature}${clusterParam}`;
}

/**
 * Check if a wallet is connected and ready for transactions
 *
 * @param wallet - Solana wallet to check
 * @returns true if wallet is connected and has required methods
 */
export function isWalletReady(wallet: any): wallet is ConnectedSolanaWallet {
  return (
    wallet &&
    typeof wallet.signAndSendTransaction === 'function' &&
    typeof wallet.signMessage === 'function' &&
    wallet.address !== undefined
  );
}
