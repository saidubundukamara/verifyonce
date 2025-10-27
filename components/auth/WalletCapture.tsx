'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useEffect, useRef, useState } from 'react';

/**
 * WalletCapture Component
 *
 * Automatically captures and syncs wallet information to the database
 * when a user successfully authenticates via Privy.
 *
 * This component:
 * 1. Monitors authentication state changes
 * 2. Detects new logins or wallet connections
 * 3. Calls the sync-user API to save wallet data to database
 * 4. Handles both embedded and external wallet types
 *
 * Based on NDDV implementation pattern.
 */
export function WalletCapture() {
  const { user, authenticated, ready } = usePrivy();
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const lastSyncedUserId = useRef<string | null>(null);
  const hasSyncedOnMount = useRef(false);

  useEffect(() => {
    // Only proceed if Privy is ready and user is authenticated
    if (!ready || !authenticated || !user) {
      return;
    }

    // Skip if we've already synced this user in this session
    if (lastSyncedUserId.current === user.id) {
      return;
    }

    // Skip if we're currently syncing
    if (syncing) {
      return;
    }

    // Sync user data to database
    syncUserToDatabase();
  }, [ready, authenticated, user, syncing]);

  /**
   * Sync user wallet and auth data to our database
   */
  const syncUserToDatabase = async () => {
    if (!user) return;

    setSyncing(true);
    setSyncError(null);

    console.log('[WalletCapture] Syncing user to database...', {
      userId: user.id,
      walletAddress: user.wallet?.address,
      walletClientType: user.wallet?.walletClientType,
    });

    try {
      const response = await fetch('/api/auth/sync-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to sync user data');
      }

      const data = await response.json();

      console.log('[WalletCapture] User sync successful:', {
        isNewUser: data.data.isNewUser,
        userId: data.data.user.id,
        walletAddress: data.data.user.walletAddress,
        walletType: data.data.user.walletType,
        segment: data.data.segment,
      });

      // Mark this user as synced
      lastSyncedUserId.current = user.id;
      hasSyncedOnMount.current = true;

      // Dispatch custom event for other components to react to
      window.dispatchEvent(
        new CustomEvent('wallet-synced', {
          detail: {
            user: data.data.user,
            segment: data.data.segment,
            isNewUser: data.data.isNewUser,
          },
        })
      );
    } catch (error) {
      console.error('[WalletCapture] Sync failed:', error);
      setSyncError(error instanceof Error ? error.message : 'Unknown error');

      // Don't prevent retry on next mount/auth change
      lastSyncedUserId.current = null;
    } finally {
      setSyncing(false);
    }
  };

  // Component doesn't render anything - it's a background sync service
  return null;
}

/**
 * Hook to listen for wallet sync events
 *
 * Usage:
 * ```tsx
 * function MyComponent() {
 *   useWalletSyncListener((data) => {
 *     console.log('Wallet synced!', data);
 *     // Refresh UI, show welcome message, etc.
 *   });
 * }
 * ```
 */
export function useWalletSyncListener(
  callback: (data: {
    user: any;
    segment: string;
    isNewUser: boolean;
  }) => void
) {
  useEffect(() => {
    const handleWalletSynced = (event: CustomEvent) => {
      callback(event.detail);
    };

    window.addEventListener('wallet-synced', handleWalletSynced as EventListener);

    return () => {
      window.removeEventListener('wallet-synced', handleWalletSynced as EventListener);
    };
  }, [callback]);
}
