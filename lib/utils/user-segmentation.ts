/**
 * User Segmentation Utilities
 *
 * Identifies and tracks user segments for analytics and UX optimization.
 * VerifyOnce serves two distinct user segments:
 * 1. Crypto-native users (external wallets, Web3 savvy)
 * 2. Mainstream users (email/social login, non-crypto)
 */

import { User as PrivyUser } from '@privy-io/react-auth';

export type UserSegment = 'crypto_native' | 'mainstream_consumer';

export interface UserSegmentData {
  segment: UserSegment;
  indicators: string[];
  onboardingFlow: 'simplified' | 'crypto_aware';
  pricing: 'volume' | 'premium';
  features: {
    showWalletDetails: boolean;
    showGasEstimates: boolean;
    showBlockchainExplorer: boolean;
    useSimplifiedLanguage: boolean;
  };
}

/**
 * Determine user segment based on Privy authentication data
 */
export function segmentUser(privyUser: PrivyUser): UserSegmentData {
  // Check if user has an external wallet (not embedded)
  // Note: Privy embedded wallets have walletClientType === 'privy'
  const hasExternalWallet = privyUser.wallet?.walletClientType !== 'privy';

  // Check authentication method
  const linkedAccounts = privyUser.linkedAccounts || [];
  const authMethod = linkedAccounts[0]?.type;

  // Indicators that suggest crypto-native user
  const cryptoIndicators: string[] = [];
  const mainstreamIndicators: string[] = [];

  if (hasExternalWallet) {
    cryptoIndicators.push('external_wallet');
  }

  if (authMethod === 'wallet') {
    cryptoIndicators.push('wallet_auth');
  }

  if (authMethod === 'email' || authMethod === 'phone') {
    mainstreamIndicators.push('email_phone_auth');
  }

  if (['google_oauth', 'apple_oauth', 'discord_oauth', 'farcaster'].includes(authMethod || '')) {
    mainstreamIndicators.push('social_auth');
  }

  // Check if user has embedded wallet (created automatically)
  // Note: Privy embedded wallets have walletClientType === 'privy'
  if (privyUser.wallet?.walletClientType === 'privy') {
    mainstreamIndicators.push('embedded_wallet');
  }

  // Determine segment (crypto-native takes precedence if mixed signals)
  const isCryptoNative = hasExternalWallet || authMethod === 'wallet';

  if (isCryptoNative) {
    return {
      segment: 'crypto_native',
      indicators: cryptoIndicators,
      onboardingFlow: 'crypto_aware',
      pricing: 'premium',
      features: {
        showWalletDetails: true,
        showGasEstimates: true,
        showBlockchainExplorer: true,
        useSimplifiedLanguage: false,
      },
    };
  }

  return {
    segment: 'mainstream_consumer',
    indicators: mainstreamIndicators,
    onboardingFlow: 'simplified',
    pricing: 'volume',
    features: {
      showWalletDetails: false,
      showGasEstimates: false,
      showBlockchainExplorer: false,
      useSimplifiedLanguage: true,
    },
  };
}

/**
 * Get user-friendly labels based on segment
 */
export function getSegmentLabels(segment: UserSegment): {
  attestation: string;
  verification: string;
  wallet: string;
  share: string;
} {
  if (segment === 'crypto_native') {
    return {
      attestation: 'Attestation',
      verification: 'KYC Verification',
      wallet: 'Wallet',
      share: 'Share Attestation',
    };
  }

  // Mainstream user - simplified language
  return {
    attestation: 'Digital ID',
    verification: 'Identity Verification',
    wallet: 'Account',
    share: 'Share Verification',
  };
}

/**
 * Get verification level recommendations based on segment
 */
export function getRecommendedVerificationLevel(segment: UserSegment): {
  recommended: string;
  reasons: string[];
} {
  if (segment === 'crypto_native') {
    return {
      recommended: 'ENHANCED',
      reasons: [
        'Required for most DeFi platforms',
        'Access to higher trading limits',
        'Better rates on lending protocols',
        '2-year validity period',
      ],
    };
  }

  return {
    recommended: 'BASIC',
    reasons: [
      'Perfect for most services',
      'Quick and affordable',
      'All you need to get started',
      '1-year validity',
    ],
  };
}

/**
 * Track user segment for analytics
 */
export function trackUserSegment(
  userId: string,
  segment: UserSegment,
  indicators: string[]
): void {
  // TODO: Integrate with analytics platform (e.g., Mixpanel, Amplitude)
  if (typeof window !== 'undefined') {
    console.log('[Analytics] User Segment', {
      userId,
      segment,
      indicators,
      timestamp: new Date().toISOString(),
    });

    // Example: Send to analytics
    // analytics.identify(userId, {
    //   segment,
    //   indicators,
    //   isCryptoNative: segment === 'crypto_native',
    // });
  }
}

/**
 * Get pricing tier based on segment
 */
export function getPricingForSegment(
  segment: UserSegment,
  verificationLevel: 'BASIC' | 'ENHANCED' | 'INSTITUTIONAL'
): {
  price: number;
  currency: string;
  description: string;
} {
  // Updated pricing for profitability after KYC provider cost analysis
  // All users pay the same price regardless of segment to ensure healthy margins
  const pricing = {
    BASIC: {
      crypto_native: { price: 5, description: 'Basic KYC for Web3 apps' },
      mainstream_consumer: { price: 5, description: 'Basic identity verification' },
    },
    ENHANCED: {
      crypto_native: { price: 15, description: 'Enhanced compliance for DeFi' },
      mainstream_consumer: { price: 15, description: 'Enhanced verification' },
    },
    INSTITUTIONAL: {
      crypto_native: { price: 50, description: 'Institution-grade compliance' },
      mainstream_consumer: { price: 50, description: 'Premium verification' },
    },
  };

  const levelPricing = pricing[verificationLevel][segment];

  return {
    ...levelPricing,
    currency: 'USD',
  };
}
