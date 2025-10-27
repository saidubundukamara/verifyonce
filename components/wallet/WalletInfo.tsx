'use client';

import { Copy, ExternalLink, Wallet, CheckCircle } from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePrivyWallet, useWalletAddress } from '@/lib/hooks/usePrivyWallet';

interface WalletInfoProps {
  /**
   * Show full wallet address instead of truncated version
   */
  showFullAddress?: boolean;

  /**
   * Show wallet balance (requires RPC connection)
   */
  showBalance?: boolean;

  /**
   * Custom className for styling
   */
  className?: string;

  /**
   * Compact mode - minimal UI
   */
  compact?: boolean;
}

/**
 * WalletInfo Component
 *
 * Displays wallet information with segment-aware UI.
 * Shows different information and styling for crypto-native vs mainstream users.
 *
 * @example
 * ```tsx
 * // Full display
 * <WalletInfo />
 *
 * // Compact mode
 * <WalletInfo compact />
 *
 * // Custom styling
 * <WalletInfo className="my-4" showBalance />
 * ```
 */
export function WalletInfo({
  showFullAddress = false,
  showBalance = false,
  className = '',
  compact = false,
}: WalletInfoProps) {
  const {
    wallet,
    isCryptoNative,
    isMainstreamUser,
    isAuthenticated,
    connectWallet,
  } = usePrivyWallet();

  const shortAddress = useWalletAddress(wallet?.address, 4);
  const [copied, setCopied] = useState(false);

  if (!isAuthenticated) {
    return (
      <Card className={className}>
        <CardContent className="pt-6">
          <div className="text-center py-4">
            <Wallet className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600 mb-4">
              {isCryptoNative ? 'Connect your wallet' : 'Set up your account'}
            </p>
            <Button onClick={connectWallet}>
              {isCryptoNative ? 'Connect Wallet' : 'Get Started'}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!wallet) {
    return null;
  }

  const handleCopyAddress = async () => {
    if (wallet.address) {
      await navigator.clipboard.writeText(wallet.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getWalletTypeLabel = () => {
    if (wallet.isEmbedded) {
      return isMainstreamUser ? 'Account Wallet' : 'Embedded Wallet';
    }
    // Capitalize wallet client type (e.g., 'phantom' -> 'Phantom')
    const clientType = wallet.walletClientType || 'External';
    return clientType.charAt(0).toUpperCase() + clientType.slice(1);
  };

  const getExplorerUrl = () => {
    const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    const clusterParam = network !== 'mainnet-beta' ? `?cluster=${network}` : '';
    return `https://solscan.io/account/${wallet.address}${clusterParam}`;
  };

  // Compact mode for use in headers/navbars
  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Badge variant={wallet.isEmbedded ? 'secondary' : 'default'}>
          {wallet.isEmbedded ? '🔒' : '🔌'} {getWalletTypeLabel()}
        </Badge>
        <code className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">
          {shortAddress}
        </code>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopyAddress}
          className="h-8 w-8 p-0"
        >
          {copied ? (
            <CheckCircle className="h-4 w-4 text-green-600" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
      </div>
    );
  }

  // Full card display
  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-indigo-600" />
            <CardTitle className="text-lg">
              {isMainstreamUser ? 'Your Account' : 'Wallet'}
            </CardTitle>
          </div>
          <Badge variant={wallet.isEmbedded ? 'secondary' : 'default'}>
            {getWalletTypeLabel()}
          </Badge>
        </div>
        <CardDescription>
          {wallet.isEmbedded
            ? isMainstreamUser
              ? 'Your secure digital identity account'
              : 'Managed by VerifyOnce for your convenience'
            : 'Connected external wallet'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Wallet Address */}
        <div>
          <p className="text-sm text-gray-600 mb-2">
            {isMainstreamUser ? 'Account ID' : 'Address'}
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-sm font-mono bg-gray-100 px-3 py-2 rounded break-all">
              {showFullAddress ? wallet.address : shortAddress}
            </code>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopyAddress}
              className="shrink-0"
            >
              {copied ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Wallet Type Info */}
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className="font-medium">Type:</span>
          <span>{wallet.chainType?.toUpperCase() || 'Solana'}</span>
          {wallet.isEmbedded && (
            <Badge variant="outline" className="text-xs">
              Self-Custodial
            </Badge>
          )}
        </div>

        {/* Balance (if enabled) */}
        {showBalance && (
          <div>
            <p className="text-sm text-gray-600 mb-1">Balance</p>
            <p className="text-lg font-semibold">-- SOL</p>
            <p className="text-xs text-gray-500">
              Connect to RPC to view balance
            </p>
          </div>
        )}

        {/* Actions */}
        {isCryptoNative && (
          <div className="pt-2 border-t">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => window.open(getExplorerUrl(), '_blank')}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              View on Solscan
            </Button>
          </div>
        )}

        {/* Info for mainstream users */}
        {isMainstreamUser && wallet.isEmbedded && (
          <div className="pt-2 border-t">
            <p className="text-xs text-gray-600">
              Your account is secured by blockchain technology. You have full
              control and ownership of your digital identity.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Inline wallet display for use in compact spaces
 */
export function WalletBadge() {
  const { wallet, isCryptoNative } = usePrivyWallet();
  const shortAddress = useWalletAddress(wallet?.address, 3);

  if (!wallet) return null;

  return (
    <Badge variant={wallet.isEmbedded ? 'secondary' : 'default'}>
      <Wallet className="h-3 w-3 mr-1" />
      {shortAddress}
      {isCryptoNative && (
        <span className="ml-1 text-xs opacity-70">
          {wallet.isEmbedded ? '🔒' : '🔌'}
        </span>
      )}
    </Badge>
  );
}

/**
 * Wallet connection status indicator
 */
export function WalletStatus() {
  const { isAuthenticated, wallet, connectWallet } = usePrivyWallet();

  if (!isAuthenticated) {
    return (
      <Button variant="outline" size="sm" onClick={connectWallet}>
        <Wallet className="h-4 w-4 mr-2" />
        Connect
      </Button>
    );
  }

  if (!wallet) {
    return (
      <Badge variant="secondary">
        <Wallet className="h-3 w-3 mr-1" />
        No Wallet
      </Badge>
    );
  }

  return (
    <Badge variant="default">
      <CheckCircle className="h-3 w-3 mr-1" />
      Connected
    </Badge>
  );
}
