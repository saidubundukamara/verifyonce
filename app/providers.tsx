'use client';

import { PrivyProvider } from '@privy-io/react-auth';
import { toSolanaWalletConnectors } from '@privy-io/react-auth/solana';
import { WalletCapture } from '@/components/auth/WalletCapture';
import { useEffect, Component, type ReactNode } from 'react';

/**
 * Console Warning Filter for Privy Internal Errors
 *
 * IMPORTANT: This suppresses ONLY development-mode warnings from Privy's internal code:
 * 1. "Each child in a list should have a unique key prop" - from Privy's walletList rendering
 * 2. "div cannot be a descendant of p" - from Privy's authentication modal UI
 *
 * These are third-party library issues in @privy-io/react-auth v3.4.1 that:
 * - Do NOT affect production functionality
 * - Are React 19 strict mode warnings
 * - Originate from Privy's minified internal components
 *
 * Our application code is correct - all components properly use 'use client' directives.
 */
function usePrivyWarningFilter() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    const originalError = console.error;
    const originalWarn = console.warn;

    // Patterns to filter (Privy-specific warnings only)
    const privyWarningPatterns = [
      /Each child in a list should have a unique "?key"? prop/i,
      /cannot be a descendant of/i,
      /cannot contain a nested/i,
      /validateDOMNesting/i,
    ];

    const shouldFilter = (message: string) => {
      // Only filter if the error is related to Privy components
      const isPrivyRelated = message.includes('privy') ||
                             message.includes('PrivyProvider') ||
                             message.includes('qm') || // Privy's minified module names
                             message.includes('ScreenRoot') ||
                             message.includes('HelpTextContainer');

      if (!isPrivyRelated) return false;

      return privyWarningPatterns.some(pattern => pattern.test(message));
    };

    console.error = (...args: any[]) => {
      const message = args.join(' ');
      if (!shouldFilter(message)) {
        originalError.apply(console, args);
      }
    };

    console.warn = (...args: any[]) => {
      const message = args.join(' ');
      if (!shouldFilter(message)) {
        originalWarn.apply(console, args);
      }
    };

    return () => {
      console.error = originalError;
      console.warn = originalWarn;
    };
  }, []);
}

/**
 * Error Boundary for Privy Provider
 *
 * Catches and gracefully handles hydration errors from Privy's internal components.
 * Prevents error propagation while logging issues for debugging.
 */
class PrivyErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    // Only catch hydration-related errors
    const isHydrationError =
      error.message?.includes('Hydration') ||
      error.message?.includes('hydration') ||
      error.message?.includes('did not match');

    if (isHydrationError) {
      console.warn('[PrivyErrorBoundary] Caught hydration error (likely from Privy):', error.message);
      // Don't show error UI for hydration mismatches - they're cosmetic
      return { hasError: false, error };
    }

    // Re-throw non-hydration errors
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    if (this.state.hasError) {
      console.error('[PrivyErrorBoundary] Caught error:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <h2>Authentication Error</h2>
          <p>There was a problem loading the authentication provider.</p>
          <button onClick={() => window.location.reload()}>Reload Page</button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Configure Solana external wallet connectors (Phantom, Solflare, Backpack, etc.)
const solanaConnectors = toSolanaWalletConnectors({
  // Rely on injected browser extensions rather than auto-connect
  // This prevents aggressive connection attempts and lets extensions be detected properly
  shouldAutoConnect: false,
});

export default function Providers({ children }: { children: React.ReactNode }) {
  // Apply warning filter for Privy's internal React warnings
  usePrivyWarningFilter();

  return (
    <PrivyErrorBoundary>
      <PrivyProvider
        appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID || ''}
        config={{
        appearance: {
          theme: 'light',
          accentColor: '#6366F1',
          logo: '/verifyonce-logo.svg',
          walletChainType: 'solana-only',
        },
        // Enable embedded wallets for mainstream users
        embeddedWallets: {
          solana: {
            createOnLogin: 'users-without-wallets',
          },
        },
        // Configure external Solana wallet connectors for crypto-native users
        // Note: Removed walletList from appearance config to reduce error surface
        // Privy will auto-detect and display available wallets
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
    </PrivyErrorBoundary>
  );
}
