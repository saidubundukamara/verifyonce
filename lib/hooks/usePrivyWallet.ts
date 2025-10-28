/**
 * Custom hook for Privy wallet operations
 *
 * Provides easy access to wallet information, user segmentation,
 * and wallet connection utilities for both embedded and external wallets.
 */

import { usePrivy, useWallets } from '@privy-io/react-auth';
import { useMemo } from 'react';
import { segmentUser, type UserSegment } from '@/lib/utils/user-segmentation';

export interface WalletInfo {
  address: string | null;
  walletClientType: string | null;
  chainType: 'solana' | null;
  isEmbedded: boolean;
  isExternal: boolean;
}

export interface UsePrivyWalletReturn {
  // Authentication state
  isAuthenticated: boolean;
  isReady: boolean;
  user: any;

  // Wallet information
  wallet: WalletInfo | null;
  allWallets: any[];

  // User segmentation
  userSegment: UserSegment | null;
  isCryptoNative: boolean;
  isMainstreamUser: boolean;

  // Actions
  login: () => void;
  logout: () => Promise<void>;
  connectWallet: () => void;

  // Wallet utilities
  getEmbeddedWallet: () => any | undefined;
  getExternalWallets: () => any[];
  hasWallet: boolean;
}

/**
 * Hook for accessing Privy wallet information and utilities
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const {
 *     isAuthenticated,
 *     wallet,
 *     isCryptoNative,
 *     connectWallet
 *   } = usePrivyWallet();
 *
 *   if (!isAuthenticated) {
 *     return <button onClick={login}>Login</button>;
 *   }
 *
 *   return (
 *     <div>
 *       <p>Wallet: {wallet?.address}</p>
 *       <p>Type: {isCryptoNative ? 'Crypto Native' : 'Mainstream'}</p>
 *     </div>
 *   );
 * }
 * ```
 */
export function usePrivyWallet(): UsePrivyWalletReturn {
  const {
    ready,
    authenticated,
    user,
    login,
    logout,
    connectOrCreateWallet,
  } = usePrivy();

  const { wallets } = useWallets();

  // Get primary wallet information
  const wallet = useMemo((): WalletInfo | null => {
    if (!user?.wallet) return null;

    const walletClientType = user.wallet.walletClientType;
    const isEmbedded = walletClientType === 'privy';

    return {
      address: user.wallet.address,
      walletClientType: walletClientType || null,
      chainType: 'solana',
      isEmbedded,
      isExternal: !isEmbedded,
    };
  }, [user]);

  // Determine user segment
  const userSegment = useMemo((): UserSegment | null => {
    if (!user) return null;
    const segmentData = segmentUser(user);
    return segmentData.segment;
  }, [user]);

  // Helper functions for wallet management
  const getEmbeddedWallet = () => {
    return wallets.find(w => w.walletClientType === 'privy');
  };

  const getExternalWallets = () => {
    return wallets.filter(w => w.walletClientType !== 'privy');
  };

  return {
    // Authentication state
    isAuthenticated: authenticated,
    isReady: ready,
    user,

    // Wallet information
    wallet,
    allWallets: wallets,

    // User segmentation
    userSegment,
    isCryptoNative: userSegment === 'crypto_native',
    isMainstreamUser: userSegment === 'mainstream_consumer',

    // Actions
    login,
    logout,
    connectWallet: connectOrCreateWallet,

    // Wallet utilities
    getEmbeddedWallet,
    getExternalWallets,
    hasWallet: wallet !== null,
  };
}

/**
 * Hook for formatting wallet addresses
 */
export function useWalletAddress(address: string | null | undefined, length: number = 4) {
  return useMemo(() => {
    if (!address) return null;
    return `${address.slice(0, length)}...${address.slice(-length)}`;
  }, [address, length]);
}

/**
 * Hook for checking if a wallet is connected and ready for transactions
 */
export function useWalletReady(): boolean {
  const { isReady, isAuthenticated, hasWallet } = usePrivyWallet();
  return isReady && isAuthenticated && hasWallet;
}
