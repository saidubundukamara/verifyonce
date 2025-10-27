'use client';

import { PrivyProvider } from '@privy-io/react-auth';
import { toSolanaWalletConnectors } from '@privy-io/react-auth/solana';
import { WalletCapture } from '@/components/auth/WalletCapture';

// Configure Solana external wallet connectors (Phantom, Solflare, Backpack, etc.)
const solanaConnectors = toSolanaWalletConnectors({
  // Rely on injected browser extensions rather than auto-connect
  // This prevents aggressive connection attempts and lets extensions be detected properly
  shouldAutoConnect: false,
});

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID || ''}
      config={{
        appearance: {
          theme: 'light',
          accentColor: '#6366F1',
          logo: '/verifyonce-logo.svg',
          // Configure wallet UI to show Solana chains only
          walletChainType: 'solana-only',
          // Wallet priority order:
          // 1. Desktop extensions (detected first, prevents redirects)
          // 2. Mobile WalletConnect (fallback for mobile users)
          walletList: [
            'detected_solana_wallets', // Desktop browser extensions (highest priority)
            'solflare',                // Specific wallet ordering
            'phantom',
            'backpack',
            'wallet_connect',          // Mobile deep-linking fallback (only if no extension)
          ],
        },
        // Enable embedded wallets for mainstream users
        embeddedWallets: {
          solana: {
            createOnLogin: 'users-without-wallets',
          },
        },
        // Configure external Solana wallet connectors for crypto-native users
        externalWallets: {
          solana: {
            connectors: solanaConnectors,
          },
        },
        // Multiple login methods for broad appeal
        loginMethods: [
          'email',
          'sms',
          'google',
          'apple',
          'discord',
          'wallet',
        ],
        // Enhanced security for KYC platform
        mfa: {
          noPromptOnMfaRequired: false,
        },
        // Legal and compliance
        legal: {
          termsAndConditionsUrl: '/terms',
          privacyPolicyUrl: '/privacy',
        },
      }}
    >
      <>
        {/* Automatically sync wallet data to database on auth */}
        <WalletCapture />
        {children}
      </>
    </PrivyProvider>
  );
}
