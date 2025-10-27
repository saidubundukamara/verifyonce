# KYC Attestation Sharing Guide

## How Users Share KYC Attestations with Consuming Applications

This guide explains how users share their KYC attestations from VerifyOnce with third-party applications like Decaf, Solflare, DeFi platforms, and traditional fintech apps.

---

## Table of Contents

1. [Overview](#overview)
2. [User Experience Flows](#user-experience-flows)
3. [Technical Integration](#technical-integration)
4. [Sharing Methods](#sharing-methods)
5. [Privacy & Security](#privacy--security)
6. [Integration Examples](#integration-examples)
7. [Business Model](#business-model)

---

## Overview

### The Problem We Solve
- **Users**: Currently verify identity 10+ times for different apps
- **Apps**: Build expensive KYC infrastructure for compliance
- **Industry**: Fragmented, slow, and inefficient verification processes

### Our Solution
- **Users**: Verify once, use everywhere via Solana Attestation Service
- **Apps**: Instant KYC verification with 5 lines of code
- **Industry**: Standardized, privacy-preserving, reusable credentials

### Key Benefits
- ⚡ **Instant Verification**: 10 seconds instead of 10 minutes
- 🔒 **Privacy-Preserving**: No personal documents shared
- 🔁 **Reusable**: One verification, unlimited applications  
- 💰 **Cost-Effective**: Apps avoid building KYC infrastructure

---

## User Experience Flows

### Scenario: User Wants Virtual Credit Card from Decaf

#### **First-Time User (No Existing KYC)**

```mermaid
sequenceDiagram
    participant User
    participant Decaf
    participant VerifyOnce
    participant SAS as Solana Attestation Service
    
    User->>Decaf: "I want a virtual credit card"
    Decaf->>User: "We need KYC verification"
    User->>Decaf: Clicks "Get Verified"
    Decaf->>User: Redirects to VerifyOnce
    User->>VerifyOnce: Completes full KYC process
    VerifyOnce->>SAS: Issues KYC attestation
    SAS->>User: Stores attestation in wallet
    User->>Decaf: Returns to Decaf app
    Decaf->>SAS: Checks for KYC attestation
    SAS->>Decaf: "Verified ✅"
    Decaf->>User: "Virtual card activated!"
```

**Time: ~5-10 minutes (one-time setup)**

#### **Returning User (Has Existing KYC)**

```mermaid
sequenceDiagram
    participant User
    participant NewDEX as New DEX Platform
    participant SAS as Solana Attestation Service
    
    User->>NewDEX: "I want to start trading"
    NewDEX->>SAS: Requests KYC attestation
    SAS->>User: "NewDEX wants to verify your KYC"
    User->>SAS: Clicks "Allow"
    SAS->>NewDEX: "Verified ✅ (Enhanced level)"
    NewDEX->>User: "Trading enabled instantly!"
```

**Time: ~10 seconds**

### Real-World User Journey

#### **Step 1: User Authentication**
```
User visits Decaf → "Get Virtual Credit Card"
                ↓
User sees: "KYC Required" with two options:
┌─────────────────────────────────────┐
│  Already verified elsewhere?        │
│  [Check for existing attestation]   │
│                                     │
│  New to KYC verification?           │
│  [Complete verification now]        │
└─────────────────────────────────────┘
```

#### **Step 2: Consent & Privacy Control**
```
If existing attestation found:
┌─────────────────────────────────────┐
│ Decaf is requesting:                │
│ ✓ Verification Level (Enhanced)     │
│ ✓ Geographic Region (US)            │
│ ✓ AML Compliance Status             │
│                                     │
│ Your personal documents will        │
│ NEVER be shared with Decaf          │
│                                     │
│ [Allow] [Customize] [Deny]          │
└─────────────────────────────────────┘
```

#### **Step 3: Instant Verification**
```
┌─────────────────────────────────────┐
│ ✅ KYC Verification Successful       │
│                                     │
│ • Level: Enhanced                   │
│ • Jurisdiction: United States       │
│ • AML Status: Clear                 │
│ • Verified by: VerifyOnce          │
│                                     │
│ Your virtual credit card is ready!  │
│ [Continue to Dashboard]             │
└─────────────────────────────────────┘
```

---

## Technical Integration

### For Consuming Applications (Decaf, Solflare, DEXs)

#### **Simple Integration (5 Lines of Code)**

```typescript
import { SolanaAttestationService } from '@solana/attestation-service';

const checkUserKYC = async (userWalletAddress: string) => {
  const sasClient = new SolanaAttestationService();
  
  const kycAttestation = await sasClient.requestAttestation({
    walletAddress: userWalletAddress,
    schemaId: "kyc_verification_v1",
    requiredClaims: {
      verificationLevel: ["enhanced", "institutional"],
      jurisdiction: ["US", "EU", "CA", "UK"],
      amlCompliant: true,
      biometricVerified: true
    },
    maxAge: 365 * 24 * 60 * 60 * 1000 // Accept attestations up to 1 year old
  });

  return kycAttestation.verified;
};

// Usage in app
const enableFeature = async (user) => {
  const isKYCVerified = await checkUserKYC(user.wallet.address);
  
  if (isKYCVerified) {
    activateVirtualCreditCard(user);
  } else {
    redirectToKYCPlatform(user);
  }
};
```

#### **Advanced Integration with Custom Requirements**

```typescript
const checkSpecificKYCRequirements = async (userWalletAddress: string) => {
  const sasClient = new SolanaAttestationService();
  
  try {
    const attestation = await sasClient.verifyAttestation({
      walletAddress: userWalletAddress,
      schemaId: "kyc_verification_v1",
      requiredClaims: {
        // For virtual credit cards - need enhanced verification
        verificationLevel: ["enhanced", "institutional"],
        
        // Geographic restrictions
        jurisdiction: ["US", "CA"], // Only US and Canada
        
        // Compliance requirements
        amlCompliant: true,
        sanctionsScreening: "passed",
        
        // Document verification
        governmentIdVerified: true,
        addressVerified: true,
        biometricVerified: true,
        
        // Age requirements (21+ for credit products)
        ageVerification: { minimumAge: 21 }
      },
      
      // Additional security checks
      minimumTrustScore: 85,
      maxAttestationAge: 180 * 24 * 60 * 60 * 1000, // 6 months max
      
      // Issuer requirements
      trustedIssuers: [
        "did:solana:verifyonce-official",
        "did:solana:civic-official",
        "did:solana:sumsub-official"
      ]
    });

    return {
      verified: attestation.verified,
      level: attestation.claims.verificationLevel,
      jurisdiction: attestation.claims.jurisdiction,
      trustScore: attestation.trustScore,
      expiresAt: attestation.claims.expiresAt
    };
    
  } catch (error) {
    console.error('KYC verification failed:', error);
    return { verified: false, error: error.message };
  }
};
```

#### **React Component Example**

```typescript
import { usePrivy } from '@privy-io/react-auth';
import { useSolanaAttestations } from '@solana/attestation-service-react';

const VirtualCreditCardButton = () => {
  const { user } = usePrivy();
  const { verifyAttestation, loading } = useSolanaAttestations();
  
  const [kycStatus, setKYCStatus] = useState<'unknown' | 'verified' | 'needed'>('unknown');

  const checkKYC = async () => {
    if (!user?.wallet?.address) return;
    
    try {
      const result = await verifyAttestation({
        walletAddress: user.wallet.address,
        schemaId: 'kyc_verification_v1',
        requiredClaims: { verificationLevel: ['enhanced'], amlCompliant: true }
      });
      
      setKYCStatus(result.verified ? 'verified' : 'needed');
    } catch (error) {
      setKYCStatus('needed');
    }
  };

  const handleGetCard = () => {
    if (kycStatus === 'verified') {
      activateVirtualCreditCard(user);
    } else {
      // Redirect to VerifyOnce with return URL
      const returnUrl = encodeURIComponent(window.location.href);
      window.location.href = `https://verifyonce.io/verify?return=${returnUrl}`;
    }
  };

  useEffect(() => {
    if (user?.wallet?.address) {
      checkKYC();
    }
  }, [user]);

  if (loading) return <div>Checking verification status...</div>;

  return (
    <div className="credit-card-section">
      {kycStatus === 'verified' ? (
        <button onClick={handleGetCard} className="btn-primary">
          ✅ Get Virtual Credit Card (Verified)
        </button>
      ) : (
        <button onClick={handleGetCard} className="btn-secondary">
          🔒 Complete KYC to Get Credit Card
        </button>
      )}
    </div>
  );
};
```

---

## Sharing Methods

### 1. **Automatic Discovery (Recommended)**

When users connect their wallet to a new app, the app automatically discovers available attestations.

```typescript
// App automatically checks for KYC when wallet connects
const discoverUserAttestations = async (walletAddress: string) => {
  const sasClient = new SolanaAttestationService();
  
  const availableAttestations = await sasClient.discoverAttestations({
    walletAddress,
    schemaTypes: ['kyc_verification', 'accredited_investor', 'professional_license']
  });

  return availableAttestations;
};
```

**User Experience:**
- User connects wallet to new DeFi app
- App shows: "✅ KYC verification found - Enable trading?"
- User clicks "Yes" → instant access

### 2. **QR Code Sharing**

For mobile-to-desktop or quick sharing scenarios.

```typescript
// Generate shareable QR code
const generateKYCQR = async (attestationId: string, permissions: string[]) => {
  const shareableToken = await createTemporaryShareToken({
    attestationId,
    claims: permissions,
    expiresIn: 3600, // 1 hour
    singleUse: true
  });

  const qrData = {
    type: 'kyc_attestation',
    token: shareableToken,
    validUntil: Date.now() + 3600000
  };

  return generateQRCode(JSON.stringify(qrData));
};
```

**User Experience:**
- User opens KYC app on phone
- Clicks "Share KYC" → generates QR code
- Scans QR from desktop app → instant verification

### 3. **Deep Link Sharing**

Direct app-to-app sharing with pre-filled verification data.

```typescript
// Generate deep link for specific app
const createShareLink = (targetApp: string, attestationId: string) => {
  const shareToken = generateSecureShareToken(attestationId);
  
  const deepLinks = {
    decaf: `https://decaf.so/verify?kyc=${shareToken}`,
    solflare: `https://solflare.com/onboard?verification=${shareToken}`,
    phantom: `phantom://kyc-verify?token=${shareToken}`
  };

  return deepLinks[targetApp];
};
```

**User Experience:**
- User in KYC app sees "Share with Decaf"
- Clicks button → opens Decaf with verification pre-filled
- Decaf immediately activates features

### 4. **Browser Extension Integration**

For seamless Web3 browsing experience.

```typescript
// Browser extension detects KYC requirements
window.addEventListener('kyc-required', async (event) => {
  const { requiredLevel, targetApp } = event.detail;
  
  const userAttestations = await getStoredAttestations();
  const matchingAttestation = findMatchingAttestation(userAttestations, requiredLevel);
  
  if (matchingAttestation) {
    // Show notification: "Share KYC with [targetApp]?"
    showKYCSharePrompt(targetApp, matchingAttestation);
  } else {
    // Show notification: "Complete KYC verification?"
    showKYCRequiredPrompt(targetApp);
  }
});
```

---

## Privacy & Security

### What Gets Shared vs. What Stays Private

#### **✅ Shared with Consuming Apps**
```json
{
  "attestation": {
    "verified": true,
    "issuer": "did:solana:verifyonce",
    "issuedAt": "2025-01-15T10:30:00Z",
    "expiresAt": "2026-01-15T10:30:00Z",
    "signature": "5KJp9X2m8N...", // Cryptographic proof
    "claims": {
      "verificationLevel": "enhanced",
      "jurisdiction": "US",
      "amlCompliant": true,
      "ageVerified": "21+",
      "biometricVerified": true,
      "sanctionsScreening": "passed"
    }
  }
}
```

#### **❌ NEVER Shared with Apps**
- Government ID documents (passport, driver's license)
- Social Security Numbers
- Home addresses
- Phone numbers
- Email addresses (unless explicitly consented)
- Bank account information
- Credit scores
- Personal photos
- Any raw identity documents

### Zero-Knowledge Proofs

For sensitive claims, users can prove statements without revealing details:

```typescript
// User can prove "I am over 21" without sharing exact age
const ageProof = generateZKProof({
  statement: "age >= 21",
  attestation: userKYCAttestation,
  reveal: false // Don't reveal actual age
});

// User can prove "I am a US resident" without sharing exact address  
const residencyProof = generateZKProof({
  statement: "jurisdiction === 'US'",
  attestation: userKYCAttestation,
  reveal: false
});
```

### Consent Management

```typescript
const consentFlow = {
  // User sees exactly what will be shared
  requestedClaims: [
    { claim: 'verificationLevel', required: true, reason: 'Regulatory compliance' },
    { claim: 'jurisdiction', required: true, reason: 'Geographic restrictions' },
    { claim: 'ageVerified', required: false, reason: 'Age-restricted products' }
  ],
  
  // User can customize what to share
  userChoices: {
    shareVerificationLevel: true,
    shareJurisdiction: true,
    shareAgeVerified: false, // User opts out
    shareOnlyMinimumRequired: true
  },
  
  // Consent is recorded on-chain
  consentAttestation: {
    timestamp: Date.now(),
    appRequested: 'decaf.so',
    userApproved: ['verificationLevel', 'jurisdiction'],
    userDenied: ['ageVerified']
  }
};
```

---

## Integration Examples

### Example 1: Decaf Virtual Credit Card

```typescript
// Decaf's KYC integration
class DecafKYCIntegration {
  private sasClient = new SolanaAttestationService();

  async checkVirtualCardEligibility(userWallet: string) {
    const requirements = {
      schemaId: 'kyc_verification_v1',
      requiredClaims: {
        verificationLevel: ['enhanced', 'institutional'],
        jurisdiction: ['US', 'CA'], // Only serve US/Canada
        amlCompliant: true,
        ageVerified: '18+', // Minimum age for credit products
        addressVerified: true // Need verified address for card delivery
      },
      maxAge: 180 * 24 * 60 * 60 * 1000 // 6 months
    };

    try {
      const attestation = await this.sasClient.verifyAttestation({
        walletAddress: userWallet,
        ...requirements
      });

      if (attestation.verified) {
        return {
          eligible: true,
          creditLimit: this.calculateCreditLimit(attestation.claims),
          instantApproval: true
        };
      } else {
        return {
          eligible: false,
          reason: 'KYC verification required',
          redirectUrl: `https://verifyonce.io/verify?return=${encodeURIComponent(window.location.href)}`
        };
      }
    } catch (error) {
      return { eligible: false, reason: error.message };
    }
  }

  private calculateCreditLimit(claims: any) {
    // Enhanced verification = higher credit limit
    if (claims.verificationLevel === 'institutional') return 10000;
    if (claims.verificationLevel === 'enhanced') return 5000;
    return 1000; // Basic
  }
}
```

### Example 2: DeFi Lending Protocol

```typescript
// Lending protocol with risk-based rates
class DeFiLendingKYC {
  async calculateLendingRate(userWallet: string, requestedAmount: number) {
    const kycData = await this.getKYCData(userWallet);
    
    let baseRate = 8.5; // 8.5% base rate
    
    if (kycData.verified) {
      // KYC users get better rates
      baseRate -= 1.5; // 7% rate
      
      if (kycData.claims.verificationLevel === 'institutional') {
        baseRate -= 1.0; // 6% rate for institutional
      }
      
      if (kycData.claims.creditScore && kycData.claims.creditScore > 750) {
        baseRate -= 0.5; // 5.5% for high credit score
      }
    }
    
    return {
      rate: baseRate,
      maxAmount: kycData.verified ? 100000 : 10000,
      instantApproval: kycData.verified,
      message: kycData.verified 
        ? 'Pre-approved based on your KYC verification'
        : 'Complete KYC for better rates and higher limits'
    };
  }

  private async getKYCData(walletAddress: string) {
    try {
      return await sasClient.verifyAttestation({
        walletAddress,
        schemaId: 'kyc_verification_v1',
        optionalClaims: ['creditScore', 'incomeVerification'] // Nice-to-have
      });
    } catch {
      return { verified: false };
    }
  }
}
```

### Example 3: NFT Marketplace Age Verification

```typescript
// Age-restricted NFT marketplace
class AgeVerifiedNFTMarketplace {
  async checkAgeVerification(userWallet: string, nftCollection: string) {
    const ageRequirements = {
      'adult-content': 18,
      'alcohol-brands': 21,
      'gambling-nfts': 21,
      'financial-products': 18
    };

    const requiredAge = ageRequirements[nftCollection] || 13;

    const zkProof = await sasClient.generateZKProof({
      walletAddress: userWallet,
      statement: `age >= ${requiredAge}`,
      schemaId: 'kyc_verification_v1',
      reveal: false // Don't reveal exact age
    });

    return {
      canAccess: zkProof.verified,
      message: zkProof.verified 
        ? `Age verified for ${nftCollection} collection`
        : `Age verification required (${requiredAge}+)`
    };
  }
}
```

---

## Business Model

### Revenue Streams

#### **1. Per-Verification Fees (From Consuming Apps)**

```typescript
const verificationPricing = {
  freeVerifications: 100, // First 100 free to encourage adoption
  
  payPerUse: {
    basic: 0.25,      // $0.25 per verification
    enhanced: 0.50,   // $0.50 per enhanced verification  
    institutional: 1.00 // $1.00 per institutional verification
  },
  
  volumeDiscounts: {
    '1000+': 0.20,    // 20% discount for 1000+ verifications/month
    '10000+': 0.15,   // 40% discount for 10000+ verifications/month
    '100000+': 0.10   // 60% discount for enterprise volume
  }
};
```

#### **2. Subscription Plans (For Regular Apps)**

```typescript
const subscriptionPlans = {
  starter: {
    price: 29,  // $29/month
    verifications: 1000,
    features: ['basic_kyc', 'api_access', 'dashboard']
  },
  
  professional: {
    price: 99,  // $99/month  
    verifications: 5000,
    features: ['enhanced_kyc', 'custom_claims', 'webhooks', 'analytics']
  },
  
  enterprise: {
    price: 299, // $299/month
    verifications: 25000,
    features: ['institutional_kyc', 'white_label', 'sla', 'dedicated_support']
  }
};
```

#### **3. White-Label Solutions**

```typescript
const whiteLabelOffering = {
  setup_fee: 5000,      // $5,000 one-time setup
  monthly_license: 500, // $500/month base license
  per_verification: 0.10, // $0.10 per verification (their branding)
  
  features: [
    'custom_branding',
    'custom_domain', 
    'api_customization',
    'dedicated_infrastructure',
    'compliance_support'
  ]
};
```

### Market Size Calculations

```typescript
const marketAnalysis = {
  // Total Addressable Market
  tam: {
    crypto_users: 50_000_000,      // Global crypto users
    fintech_users: 2_000_000_000,  // Global fintech users
    kyc_price_average: 5,          // Average KYC cost
    annual_verifications: 3,       // Average re-verifications per year
    
    total_tam: (50_000_000 + 2_000_000_000) * 5 * 3 // $30.75 billion
  },
  
  // Serviceable Addressable Market (our approach)
  sam: {
    accessible_users: 200_000_000, // Users we can realistically reach
    average_revenue_per_user: 10,  // Mix of crypto + fintech
    market_size: 200_000_000 * 10  // $2 billion
  },
  
  // Serviceable Obtainable Market (realistic capture)
  som: {
    market_share_target: 0.01, // 1% market share in 5 years
    revenue_projection: 2_000_000_000 * 0.01 // $20 million annual revenue
  }
};
```

### Revenue Projections

```typescript
const revenueProjections = {
  year1: {
    crypto_verifications: 5000 * 12,      // 60K verifications
    fintech_verifications: 15000 * 12,    // 180K verifications  
    average_price: 3.50,
    total_revenue: (60000 + 180000) * 3.50, // $840K
  },
  
  year2: {
    crypto_verifications: 15000 * 12,     // 180K verifications
    fintech_verifications: 50000 * 12,    // 600K verifications
    enterprise_contracts: 50000 * 12,     // 600K enterprise
    average_price: 4.00,
    total_revenue: (180000 + 600000 + 600000) * 4.00, // $5.52M
  },
  
  year3: {
    total_verifications: 5000000,         // 5M annual verifications
    average_price: 4.50,
    subscription_revenue: 500000,         // $500K from subscriptions
    white_label_revenue: 1000000,        // $1M from white-label
    total_revenue: 5000000 * 4.50 + 500000 + 1000000, // $24M
  }
};
```

### Partnership Revenue Sharing

```typescript
const partnershipModel = {
  // Revenue sharing with integration partners
  decaf_partnership: {
    revenue_share: 30, // 30% of verification revenue
    volume_bonus: {
      '10000+_users': 5,  // Additional 5% for bringing 10K+ users
      '100000+_users': 10 // Additional 10% for bringing 100K+ users
    }
  },
  
  // Referral program for developers
  developer_referrals: {
    new_app_signup: 100,        // $100 for each new app integration
    revenue_share: 10,          // 10% of revenue from referred apps
    bonus_tiers: {
      '5_apps': 500,   // $500 bonus at 5 referrals
      '25_apps': 2500, // $2,500 bonus at 25 referrals  
      '100_apps': 10000 // $10,000 bonus at 100 referrals
    }
  }
};
```

---

## Implementation Checklist

### For VerifyOnce Platform

- [ ] **SAS Schema Creation**
  - [ ] Design comprehensive KYC attestation schema
  - [ ] Include privacy-preserving claim structure
  - [ ] Add expiration and renewal mechanisms

- [ ] **User Dashboard**
  - [ ] Attestation management interface
  - [ ] Sharing controls and permissions
  - [ ] QR code generation for mobile sharing
  - [ ] Deep link creation for specific apps

- [ ] **API Development**
  - [ ] RESTful API for app integrations
  - [ ] Webhook system for real-time updates
  - [ ] Rate limiting and usage analytics
  - [ ] Developer documentation and SDKs

- [ ] **Privacy Controls**
  - [ ] Zero-knowledge proof generation
  - [ ] Granular consent management
  - [ ] Data minimization controls
  - [ ] Audit logging for compliance

### For Consuming Apps

- [ ] **Integration Setup**
  - [ ] Install SAS SDK dependency
  - [ ] Configure attestation requirements
  - [ ] Implement user consent flow
  - [ ] Add fallback for non-verified users

- [ ] **User Experience**
  - [ ] Smooth verification request flow
  - [ ] Clear privacy information display
  - [ ] Instant approval for verified users
  - [ ] Graceful degradation for unverified users

- [ ] **Business Logic**
  - [ ] Risk-based feature enabling
  - [ ] Dynamic pricing based on verification level
  - [ ] Compliance reporting integration
  - [ ] Analytics and conversion tracking

---

## Getting Started

### For Apps Wanting to Integrate

1. **Sign up** for VerifyOnce API access
2. **Install** the SAS SDK: `npm install @solana/attestation-service`
3. **Configure** your KYC requirements
4. **Implement** the verification flow in your app
5. **Test** with sandbox attestations
6. **Go live** and start accepting verified users

### Sample Integration (5 Minutes)

```bash
# Install dependencies
npm install @solana/attestation-service @privy-io/react-auth

# Add environment variables
NEXT_PUBLIC_SAS_RPC_URL=https://api.mainnet-beta.solana.com
SAS_VERIFICATION_SCHEMA=kyc_verification_v1
```

```typescript
// pages/kyc-check.tsx
import { useSolanaAttestations } from '@solana/attestation-service-react';

export default function KYCProtectedFeature() {
  const { verifyAttestation, loading } = useSolanaAttestations();
  const { user } = usePrivy();

  const checkKYC = async () => {
    if (!user?.wallet?.address) return false;
    
    const result = await verifyAttestation({
      walletAddress: user.wallet.address,
      schemaId: process.env.SAS_VERIFICATION_SCHEMA,
      requiredClaims: { verificationLevel: ['enhanced'] }
    });
    
    return result.verified;
  };

  // Your protected feature here
  return (
    <div>
      {/* KYC-protected content */}
    </div>
  );
}
```

---

This guide provides everything needed to understand and implement KYC attestation sharing. The system creates a seamless, privacy-preserving experience that benefits users (verify once, use everywhere), apps (instant verification), and the broader ecosystem (standardized compliance).