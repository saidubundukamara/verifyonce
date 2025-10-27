# Missing Features & Implementation Gaps

**Document Version:** 1.0
**Last Updated:** 2025-10-24
**Status:** Phase 3 Complete → Phase 4-6 Pending

This document outlines the missing features and implementation gaps identified in the VerifyOnce platform. These features are critical for completing Phases 4-6 and achieving production readiness.

---

## Table of Contents

### Part I: Strategic Feature Recommendations (Revenue & Growth)
1. [TIER 1: Revenue Accelerators](#tier-1-revenue-accelerators)
2. [TIER 2: Compliance & Risk Management](#tier-2-compliance--risk-management)
3. [TIER 3: Integration Ecosystem](#tier-3-integration-ecosystem)
4. [TIER 4: Advanced Technical Features](#tier-4-advanced-technical-features)
5. [TIER 5: User Experience Enhancements](#tier-5-user-experience-enhancements)
6. [TIER 6: Blockchain/Web3 Features](#tier-6-blockchainweb3-features)
7. [TIER 7: Analytics & Business Intelligence](#tier-7-analytics--business-intelligence)

### Part II: Missing Implementation Details
8. [Missing UI Components & Pages](#8-missing-ui-components--pages)
9. [Arweave/IPFS Integration](#9-arweaveipfs-integration)
10. [Advanced Privacy & Security](#10-advanced-privacy--security)
11. [Blockchain Operations](#11-blockchain-operations)
12. [Third-Party Integration SDK](#12-third-party-integration-sdk)
13. [Compliance & Admin Tools](#13-compliance--admin-tools)

---

# PART I: STRATEGIC FEATURE RECOMMENDATIONS

## TIER 1: Revenue Accelerators

### 1.1 API-First B2B2C Platform 💰

**Status:** ❌ Not Implemented
**Priority:** CRITICAL
**Revenue Impact:** 🔥🔥🔥🔥🔥

**Why This Matters:**
Your current model is B2C only. The real money is in B2B2C - partners consuming your verification infrastructure.

**Features to Build:**

#### Partner API Endpoints
```typescript
POST   /api/partners/verify-user           // Verify attestations externally
GET    /api/partners/verification-status/:userId
GET    /api/partners/attestations/:id/verify
POST   /api/partners/webhooks/subscribe
```

#### Revenue Model
- Partners pay per verification check: **$0.50/check**
- Zero marginal cost (attestations already on-chain)
- **Infinite margin** on attestation checks

#### Revenue Potential
```
10 partners × 1000 checks/month @ $0.50 = $5,000/month recurring
Zero cost to serve = 100% margin
Scalable to millions of checks/month
```

#### Partner Dashboard Features
- API key management with scoped permissions
- Usage analytics (requests, success rate, latency)
- Billing and invoicing
- Webhook configuration
- Rate limit management
- Sandbox environment

**Implementation:**
```
lib/services/partner.service.ts
app/api/partners/verify-attestation/route.ts
app/api/partners/webhooks/subscribe/route.ts
app/partners/dashboard/page.tsx
components/partners/PartnerDashboard.tsx
components/partners/APIKeyManager.tsx
components/partners/UsageChart.tsx
```

**Estimated Effort:** 2-3 weeks

---

### 1.2 Verification Marketplace 🏪

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Revenue Impact:** 🔥🔥🔥🔥

**Current Problem:** Single KYC provider = vendor lock-in risk

**Solution:** Multi-provider marketplace with dynamic routing

#### Provider Options
| Provider | Cost | Strengths | Coverage |
|----------|------|-----------|----------|
| **Stripe Identity** | $1.50 | Fast, reliable | 100+ countries |
| **Onfido** | $2.00 | Best fraud detection | Global |
| **Persona** | $1.75 | US-focused | USA |
| **Sumsub** | $1.25 | Emerging markets | 220+ countries |
| **Civic** | $1.00 | Crypto-native | Global |

#### Dynamic Routing Logic
```typescript
async function selectOptimalProvider(
  user: User,
  tier: VerificationLevel
): Promise<KYCProvider> {
  // Route based on:
  // 1. User location (jurisdiction-specific providers)
  // 2. Cost optimization (cheapest with acceptable quality)
  // 3. Success rate (ML-based provider selection)
  // 4. Provider availability (failover if one is down)

  if (user.jurisdiction === 'US' && tier === 'BASIC') {
    return 'persona';  // Best for US basic KYC
  } else if (user.jurisdiction in EMERGING_MARKETS) {
    return 'sumsub';   // Best pricing for emerging markets
  } else if (tier === 'INSTITUTIONAL') {
    return 'onfido';   // Best for high-assurance verification
  } else {
    return 'stripe';   // Default fallback
  }
}
```

#### Benefits
- **Negotiate volume discounts:** 20-40% off with multiple providers
- **Increase margins:** 58-93% → **70-95%**
- **Redundancy:** Failover if one provider has downtime
- **Geographic optimization:** Best provider per region
- **Cost optimization:** Route to cheapest viable option

**Implementation:**
```typescript
// lib/services/kyc/provider-selector.service.ts
export class ProviderSelectorService {
  async selectProvider(
    user: User,
    tier: VerificationLevel
  ): Promise<KYCProvider> {
    const candidates = await this.getAvailableProviders(user.jurisdiction);

    // Score each provider
    const scored = candidates.map(provider => ({
      provider,
      score: this.calculateScore(provider, user, tier)
    }));

    // Sort by score (highest first)
    scored.sort((a, b) => b.score - a.score);

    return scored[0].provider;
  }

  private calculateScore(
    provider: KYCProvider,
    user: User,
    tier: VerificationLevel
  ): number {
    let score = 0;

    // Cost (lower is better)
    score += (5 - provider.cost) * 20;

    // Success rate (higher is better)
    score += provider.successRate * 30;

    // Jurisdiction support
    if (provider.supportedCountries.includes(user.jurisdiction)) {
      score += 25;
    }

    // Speed (faster is better)
    score += (10 - provider.avgProcessingTime) * 10;

    // Current load (prefer less loaded)
    score += (100 - provider.currentLoad) * 0.15;

    return score;
  }
}
```

**Database Schema:**
```prisma
model KYCProviderConfig {
  id                String   @id @default(cuid())
  provider          KycProvider
  enabled           Boolean  @default(true)
  priority          Int      @default(0)

  // Pricing
  costBasic         Decimal
  costEnhanced      Decimal
  costInstitutional Decimal

  // Performance metrics
  successRate       Float    // 0-100
  avgProcessingTime Int      // seconds
  currentLoad       Int      // 0-100

  // Capabilities
  supportedCountries String[]
  supportedDocuments String[]
  supportedTiers    VerificationLevel[]

  // API credentials (encrypted)
  apiKeyEncrypted   String
  apiSecretEncrypted String?
  webhookSecret     String?

  updatedAt         DateTime @updatedAt

  @@map("kyc_provider_configs")
}
```

**Estimated Effort:** 3-4 weeks

---

### 1.3 White-Label Solution 🎨

**Status:** ❌ Not Implemented
**Priority:** HIGH (Enterprise play)
**Revenue Impact:** 🔥🔥🔥🔥🔥

**Value Proposition:**
Enterprises pay 10-50x for branded verification with their logo, colors, and domain.

#### Offering
- **Fully branded verification flow**
  - Custom logo, colors, fonts
  - Custom domain (verify.yourcompany.com)
  - Custom email templates
  - Custom legal documents (T&C, Privacy Policy)
- **Dedicated infrastructure**
  - Isolated database tenant
  - Dedicated API keys
  - Custom rate limits
- **SLA guarantees**
  - 99.9% uptime
  - < 30 second verification time
  - Priority support

#### Pricing Model
```typescript
const whiteLabelPricing = {
  setupFee: {
    basic: 10000,      // $10K for basic white-label
    premium: 30000,    // $30K with custom features
    enterprise: 50000  // $50K with dedicated infrastructure
  },
  monthly: {
    basic: 2000,       // $2K/month platform fee
    premium: 5000,     // $5K/month
    enterprise: 10000  // $10K/month + custom pricing
  },
  perVerification: {
    basic: 3,          // $3 per verification
    enhanced: 6,       // $6 per verification
    institutional: 15  // $15 per verification
  }
};

// Example: Enterprise customer with 1000 verifications/month
// Setup: $50,000 (one-time)
// Monthly: $10,000 (platform fee) + (500 basic × $3) + (300 enhanced × $6) + (200 institutional × $15)
//        = $10,000 + $1,500 + $1,800 + $3,000 = $16,300/month
// Annual: $50,000 + ($16,300 × 12) = $245,600/year from ONE customer
```

#### Target Customers
- **Crypto Exchanges:** Coinbase, Kraken, Binance US
- **Fintech Apps:** Chime, Cash App, Robinhood
- **NFT Marketplaces:** OpenSea, Magic Eden, Blur
- **DeFi Platforms:** Uniswap, Aave, Compound
- **Gaming Platforms:** Immutable, Gala Games

#### ROI
**1 enterprise customer = 1000+ retail users in revenue**

#### Implementation
```typescript
// Multi-tenant architecture
model Tenant {
  id              String   @id @default(cuid())
  name            String
  domain          String   @unique  // verify.customer.com
  tier            TenantTier

  // Branding
  logo            String?
  primaryColor    String   @default("#000000")
  secondaryColor  String   @default("#FFFFFF")
  fontFamily      String   @default("Inter")

  // Configuration
  settings        Json
  legalDocs       Json     // Custom T&C, Privacy Policy

  // Billing
  setupFee        Decimal
  monthlyFee      Decimal
  perVerificationFee Decimal

  // Limits
  monthlyVerificationLimit Int?
  rateLimit       Int      @default(1000)

  users           User[]
  verifications   Verification[]

  createdAt       DateTime @default(now())

  @@map("tenants")
}

enum TenantTier {
  BASIC
  PREMIUM
  ENTERPRISE
}

// Update User model to include tenantId
model User {
  // ... existing fields
  tenantId        String?
  tenant          Tenant?  @relation(fields: [tenantId], references: [id])
}
```

**Features:**
```
app/[tenant]/
├── page.tsx                    # Tenant-specific landing page
├── verification/page.tsx       # Branded verification flow
└── styles.css                  # Custom CSS per tenant

lib/services/tenant.service.ts  # Tenant management
lib/middleware/tenant-resolver.ts  # Resolve tenant from domain
components/tenant/BrandedLayout.tsx
components/tenant/CustomTheme.tsx
```

**Estimated Effort:** 4-6 weeks

---

### 1.4 Enterprise Volume Pricing & Contracts 💼

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Revenue Impact:** 🔥🔥🔥🔥

**Current:** Fixed pricing ($5/$15/$50)
**Add:** Programmatic volume-based pricing

#### Pricing Tiers
```typescript
const pricingTiers = {
  RETAIL: {
    basic: 5.00,
    enhanced: 15.00,
    institutional: 50.00,
    threshold: 0  // No volume discount
  },
  STARTUP: {
    basic: 3.50,       // 30% discount
    enhanced: 10.00,   // 33% discount
    institutional: 35.00,  // 30% discount
    threshold: 100     // 1-100 verifications/month
  },
  GROWTH: {
    basic: 2.50,       // 50% discount
    enhanced: 7.50,    // 50% discount
    institutional: 25.00,  // 50% discount
    threshold: 1000    // 100-1000/month
  },
  ENTERPRISE: {
    basic: 1.50,       // 70% discount (match cost + margin)
    enhanced: 5.00,    // 67% discount
    institutional: 15.00,  // 70% discount
    threshold: 10000   // 1000+/month (custom contracts)
  }
};
```

#### Dynamic Pricing Calculation
```typescript
async function calculatePrice(
  customerId: string,
  tier: VerificationLevel
): Promise<number> {
  // Get customer's monthly volume
  const monthlyVolume = await getMonthlyVolume(customerId);

  // Determine pricing tier
  let pricingTier: PricingTier;
  if (monthlyVolume >= 10000) pricingTier = 'ENTERPRISE';
  else if (monthlyVolume >= 1000) pricingTier = 'GROWTH';
  else if (monthlyVolume >= 100) pricingTier = 'STARTUP';
  else pricingTier = 'RETAIL';

  // Return tier-specific price
  return pricingTiers[pricingTier][tier.toLowerCase()];
}
```

#### Annual Contracts
```typescript
model EnterpriseContract {
  id                String   @id @default(cuid())
  customerId        String
  customer          Customer @relation(fields: [customerId], references: [id])

  // Contract terms
  startDate         DateTime
  endDate           DateTime
  autoRenew         Boolean  @default(true)

  // Pricing
  baseMonthlyFee    Decimal  // Minimum monthly fee
  priceBasic        Decimal
  priceEnhanced     Decimal
  priceInstitutional Decimal

  // Volume commitments
  minimumMonthlyVerifications Int?
  maximumMonthlyVerifications Int?

  // Overage pricing
  overagePriceBasic Decimal?

  // Payment terms
  paymentTerms      String   // "Net 30", "Net 60"
  billingFrequency  String   // "monthly", "quarterly", "annual"

  // SLA
  uptimeGuarantee   Float    // 99.9%
  responseTime      Int      // seconds

  // Support
  dedicatedSupport  Boolean  @default(false)
  slackChannel      Boolean  @default(false)

  status            ContractStatus @default(DRAFT)
  signedAt          DateTime?

  @@map("enterprise_contracts")
}

enum ContractStatus {
  DRAFT
  PENDING_SIGNATURE
  ACTIVE
  EXPIRED
  CANCELLED
}
```

#### Benefits
- **Lock in recurring revenue** with annual contracts
- **Predictable cash flow** with prepayment
- **Higher margins** at volume (economies of scale)
- **Customer stickiness** (switching costs increase)

**Estimated Effort:** 2-3 weeks

---

### 1.5 Continuous Monitoring & Re-Verification 🔄

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Revenue Impact:** 🔥🔥🔥🔥

**Current:** One-time verification
**Add:** Subscription model for ongoing compliance monitoring

#### Concept
- Monitor user's blockchain activity for red flags
- Alert if wallet interacts with sanctioned addresses
- Auto-expire attestations if risk score changes
- Periodic re-verification reminders

#### Pricing
```typescript
const monitoringPricing = {
  perUser: 2.00,        // $2/month per monitored user
  minUsers: 100,        // Minimum 100 users ($200/month minimum)
  frequency: 'realtime' // or 'daily', 'weekly'
};

// Revenue Example:
// Crypto exchange with 10,000 verified users
// 10,000 × $2/month = $20,000/month = $240,000/year
// Mostly passive income (automated monitoring)
```

#### Features
- **Real-time monitoring**
  - Transaction monitoring (via Chainalysis)
  - Sanctions list updates
  - PEP status changes
  - Adverse media alerts
- **Automated actions**
  - Email alerts to customer
  - Webhook notifications
  - Auto-revoke attestation if critical risk
  - Request re-verification
- **Dashboard**
  - Active monitoring subscriptions
  - Alert history
  - Risk trend analysis

#### Database Schema
```prisma
model MonitoringSubscription {
  id              String   @id @default(cuid())
  customerId      String   // The partner/platform, not end user
  userId          String

  user            User     @relation(fields: [userId], references: [id])

  status          MonitoringStatus @default(ACTIVE)
  frequency       MonitoringFrequency

  // Monitoring scope
  monitorWallet   Boolean  @default(true)
  monitorSanctions Boolean @default(true)
  monitorPEP      Boolean  @default(false)
  monitorMedia    Boolean  @default(false)

  // Last check
  lastCheck       DateTime?
  nextCheck       DateTime

  // Alerts
  alerts          MonitoringAlert[]

  // Pricing
  pricePerMonth   Decimal  @default(2.00)

  startedAt       DateTime @default(now())
  expiresAt       DateTime?

  @@map("monitoring_subscriptions")
}

model MonitoringAlert {
  id              String   @id @default(cuid())
  subscriptionId  String
  subscription    MonitoringSubscription @relation(fields: [subscriptionId], references: [id])

  alertType       AlertType
  severity        Severity

  title           String
  description     String
  details         Json

  // Actions taken
  notified        Boolean  @default(false)
  notifiedAt      DateTime?
  resolved        Boolean  @default(false)
  resolvedAt      DateTime?
  resolvedBy      String?

  createdAt       DateTime @default(now())

  @@map("monitoring_alerts")
}

enum MonitoringStatus {
  ACTIVE
  PAUSED
  CANCELLED
  EXPIRED
}

enum MonitoringFrequency {
  REALTIME
  HOURLY
  DAILY
  WEEKLY
}

enum AlertType {
  SANCTIONS_HIT
  HIGH_RISK_TRANSACTION
  PEP_MATCH
  ADVERSE_MEDIA
  WALLET_FLAGGED
  RISK_SCORE_INCREASED
}

enum Severity {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}
```

#### API Endpoints
```typescript
POST   /api/monitoring/subscribe         // Start monitoring a user
DELETE /api/monitoring/unsubscribe/:id   // Stop monitoring
GET    /api/monitoring/alerts            // Get alerts for customer
PATCH  /api/monitoring/alerts/:id        // Resolve alert
GET    /api/monitoring/stats             // Monitoring statistics
```

**Estimated Effort:** 3-4 weeks

---

## TIER 2: Compliance & Risk Management

### 2.1 Real-Time AML/Sanctions Screening ⚖️

**Status:** ❌ Not Implemented
**Priority:** CRITICAL (Institutional requirement)
**Revenue Impact:** 🔥🔥🔥🔥

**Current Gap:** Stripe Identity doesn't include AML screening

#### Why This Matters
- **Required for institutional tier** (exchanges, banks)
- **Protects platform** from regulatory fines
- **Enables higher pricing** ($50 institutional tier justified)
- **Competitive advantage** over basic KYC providers

#### Provider Integrations

**Chainalysis (Recommended for crypto)**
- On-chain transaction monitoring
- Sanctions screening (OFAC, UN, EU)
- Wallet risk scoring
- Cost: ~$0.10-$0.50 per check

**ComplyAdvantage**
- Global sanctions lists
- PEP database (Politically Exposed Persons)
- Adverse media screening
- Cost: ~$0.25-$1.00 per check

**Elliptic**
- Crypto-focused AML
- Wallet screening
- Transaction monitoring
- Cost: Custom enterprise pricing

#### Enhanced Institutional Tier Cost Structure
```typescript
const institutionalCosts = {
  stripe: 1.50,           // KYC verification
  chainalysis: 0.50,      // AML screening
  complyAdvantage: 0.25,  // Sanctions + PEP (if needed)
  total: 2.25
};

const pricing = {
  sell: 50.00,
  cost: 2.25,
  profit: 47.75,
  margin: '95.5%'  // Still excellent!
};
```

#### Implementation
See Section 13.2 for detailed implementation

**Estimated Effort:** 7-10 days

---

### 2.2 Manual Review Queue & Dispute Resolution 👨‍⚖️

**Status:** ❌ Not Implemented
**Priority:** HIGH

**Why:** Not all verifications can be automated

#### Features
- **Review Queue**
  - Pending verifications requiring manual review
  - Filter by risk level, deadline, assignee
  - SLA countdown timers (30-day GDPR deadline)
  - Bulk approve/reject

- **Dispute Resolution**
  - User appeals for rejected verifications
  - Request additional documents
  - Internal notes (staff only)
  - Email communication with users

- **Analytics**
  - Review times (average, median, P95)
  - Approval/rejection rates
  - Reviewer performance metrics
  - Fraud detection accuracy

See Section 8.5 for detailed implementation

**Estimated Effort:** 10-14 days

---

### 2.3 Fraud Detection & Risk Scoring 🤖

**Status:** ❌ Not Implemented
**Priority:** MEDIUM (Future enhancement)

#### ML-Powered Fraud Detection

**Signals to Track:**
- Device fingerprinting
- IP reputation
- Velocity checks (multiple accounts from same device)
- Document forensics (detect photoshop)
- Behavioral biometrics (typing patterns, mouse movements)
- Network analysis (identity graph)

**Fraud Score:**
```typescript
interface FraudScore {
  score: number;           // 0-100 (100 = definitely fraud)
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  signals: {
    deviceFingerprint: { match: boolean; confidence: number };
    ipReputation: { score: number; vpn: boolean };
    velocityCheck: { suspicious: boolean; accountCount: number };
    documentTampering: { detected: boolean; confidence: number };
    behavioralBiometrics: { human: boolean; botScore: number };
  };
  recommendation: 'APPROVE' | 'REVIEW' | 'REJECT';
}
```

**Training Data:**
- Successful verifications (negatives)
- Failed verifications (positives)
- Manual review outcomes (labels)

**Tools:**
- **Sift Science** - Turnkey fraud detection
- **Forter** - Real-time fraud prevention
- **Custom ML model** - TensorFlow/PyTorch

**Estimated Effort:** 6-8 weeks

---

## TIER 3: Integration Ecosystem

### 3.1 OAuth/OIDC Provider - "Sign in with VerifyOnce" 🔐

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Revenue Impact:** 🔥🔥🔥🔥

**Game Changer:** Become an identity provider like "Sign in with Google"

#### Value Proposition
Users verify once with VerifyOnce → Apps integrate "Sign in with VerifyOnce" → Apps get verified identity + attestation → Users never re-verify

#### OAuth 2.0 + OpenID Connect Flow
```typescript
// 1. Authorization endpoint
GET /oauth/authorize?
  client_id=app_123&
  redirect_uri=https://app.com/callback&
  response_type=code&
  scope=openid profile email kyc&
  state=xyz

// 2. Token endpoint
POST /oauth/token
{
  "grant_type": "authorization_code",
  "code": "auth_code_xyz",
  "client_id": "app_123",
  "client_secret": "secret_abc",
  "redirect_uri": "https://app.com/callback"
}

// Response:
{
  "access_token": "at_xyz...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "id_token": "eyJhbGc...",
  "refresh_token": "rt_abc..."
}

// 3. UserInfo endpoint
GET /oauth/userinfo
Authorization: Bearer at_xyz...

// Response:
{
  "sub": "user_123",
  "email": "user@example.com",
  "email_verified": true,
  "kyc_level": "ENHANCED",
  "attestation_id": "att_xyz",
  "jurisdiction": "US",
  "age_over_18": true,
  "age_over_21": true,
  "verified_at": "2025-01-01T00:00:00Z"
}
```

#### Benefits
- **Network Effects:** More users → more apps → more users
- **Lock-in:** Apps integrate once, users verified forever
- **Monetization:** Charge per OAuth login ($0.10/login) or monthly subscription
- **Data:** Understand which apps users connect to

#### Pricing Model
```typescript
const oauthPricing = {
  free: {
    monthlyActiveUsers: 1000,
    price: 0
  },
  startup: {
    monthlyActiveUsers: 10000,
    price: 99  // $99/month
  },
  growth: {
    monthlyActiveUsers: 100000,
    price: 499  // $499/month
  },
  enterprise: {
    unlimited: true,
    price: 'custom'  // $2000+/month
  }
};
```

**Estimated Effort:** 4-5 weeks

---

### 3.2 SDK Libraries (Multi-Language) 👨‍💻

**Status:** ❌ Not Implemented
**Priority:** HIGH

**Current:** No SDK
**Goal:** Official SDKs in 5+ languages

#### Languages
1. **JavaScript/TypeScript** (priority 1)
2. **Python** (priority 2)
3. **Go** (priority 3)
4. **Rust** (priority 4)
5. **Ruby** (priority 5)

#### Example: JavaScript SDK
```bash
npm install @verifyonce/sdk
```

```typescript
import { VerifyOnce } from '@verifyonce/sdk';

const client = new VerifyOnce({ apiKey: 'pk_live_...' });

// Check if user is verified
const attestation = await client.verifyUser('user@example.com');

if (attestation.kycLevel === 'ENHANCED') {
  // Grant access
}

// Age gate
const isOver21 = await client.verifyAge('user@example.com', 21);
```

See Section 12.1 for detailed implementation

**Estimated Effort:** 5-7 days per language

---

### 3.3 Embeddable Widgets & No-Code Integration 🧩

**Status:** ❌ Not Implemented
**Priority:** HIGH

**Why:** Lower barrier to entry for non-technical users

#### Drop-in Widget
```html
<script src="https://cdn.verifyonce.com/widget.js"></script>
<div data-verifyonce-widget
     data-api-key="pk_live_..."
     data-level="BASIC"
     data-theme="dark">
</div>
```

#### Shopify Plugin
- One-click install from Shopify App Store
- Age verification for alcohol/tobacco
- KYC for high-value purchases
- Huge TAM: **4 million+ merchants**

#### WordPress Plugin
- WooCommerce integration
- Easy configuration
- No coding required

See Section 12.2 for detailed implementation

**Estimated Effort:** 7-10 days

---

## TIER 4: Advanced Technical Features

### 4.1 GraphQL API

**Status:** ❌ Not Implemented
**Priority:** MEDIUM

**Current:** REST only
**Add:** GraphQL for flexible queries

#### Benefits
- Reduce API calls (fetch exactly what you need)
- Better mobile performance (less bandwidth)
- Self-documenting API (introspection)
- Real-time subscriptions

#### Example Query
```graphql
query GetUserVerification($userId: ID!) {
  user(id: $userId) {
    id
    email
    verifications {
      id
      level
      status
      attestation {
        address
        expiresAt
        onChainHash
      }
      documents {
        type
        status
      }
    }
  }
}
```

**Implementation:**
```bash
npm install graphql @apollo/server
```

```typescript
// app/api/graphql/route.ts
import { ApolloServer } from '@apollo/server';
import { startServerAndCreateNextHandler } from '@as-integrations/next';

const typeDefs = `
  type Query {
    user(id: ID!): User
    attestation(id: ID!): Attestation
  }

  type User {
    id: ID!
    email: String
    verifications: [Verification]
  }

  type Verification {
    id: ID!
    level: VerificationLevel
    status: VerificationStatus
    attestation: Attestation
  }
`;

const resolvers = {
  Query: {
    user: async (_, { id }) => {
      return await userRepository.findById(id);
    }
  }
};

const server = new ApolloServer({ typeDefs, resolvers });
const handler = startServerAndCreateNextHandler(server);

export { handler as GET, handler as POST };
```

**Estimated Effort:** 2-3 weeks

---

### 4.2 Background Job Processing ⚙️

**Status:** ❌ Not Implemented
**Priority:** HIGH

**Current:** Synchronous operations
**Problem:** Document encryption, attestation creation block HTTP requests

#### Add: Bull/BullMQ + Redis
```bash
npm install bull redis
```

```typescript
// lib/queues/verification.queue.ts
import Queue from 'bull';

export const verificationQueue = new Queue('verification', {
  redis: {
    host: process.env.REDIS_HOST,
    port: 6379
  }
});

// Jobs
verificationQueue.process('encryptDocument', async (job) => {
  const { documentId, userId } = job.data;
  await encryptionService.encryptDocument(documentId, userId);
});

verificationQueue.process('generateAttestation', async (job) => {
  const { verificationId } = job.data;
  await sasClient.createAttestation(verificationId);
});

verificationQueue.process('sendWebhook', async (job) => {
  const { url, payload } = job.data;
  await webhookService.send(url, payload);
});
```

#### Benefits
- **Faster API responses** (return immediately, process in background)
- **Retry failed operations** (automatic retry with exponential backoff)
- **Scale workers independently** (horizontal scaling)
- **Monitor job health** (Bull Board dashboard)

**Estimated Effort:** 1 week

---

### 4.3 Real-Time Updates with WebSockets 📡

**Status:** ❌ Not Implemented
**Priority:** MEDIUM

**Current:** Polling for verification status (every 5 seconds)
**Add:** WebSocket/SSE for live updates

```typescript
// Client
import io from 'socket.io-client';

const socket = io('wss://verifyonce.com');
socket.emit('subscribe', { verificationId: 'ver_123' });

socket.on('verification:updated', (data) => {
  setStatus(data.status);
  setProgress(data.progress);
});

// Server
io.to(verificationId).emit('verification:updated', {
  status: 'APPROVED',
  progress: 100,
  attestation: {...}
});
```

**Benefits:**
- Instant feedback (no polling delay)
- Reduced server load (no polling requests)
- Better UX (real-time progress)

**Estimated Effort:** 2-3 days

---

### 4.4 Multi-Region Deployment 🌍

**Status:** ❌ Not Implemented
**Priority:** MEDIUM

**Current:** Single region
**Goal:** Edge deployment for global users

#### Architecture
```
US East (Primary):
- Vercel Edge Functions
- AWS RDS Multi-AZ (PostgreSQL)

EU West (GDPR compliance):
- EU data stays in EU
- Vercel Edge (Frankfurt)

Asia Pacific:
- Low latency for APAC users
- Vercel Edge (Tokyo, Singapore)

CDN: Cloudflare for static assets
Database: Multi-region read replicas
File Storage: S3 + CloudFront or Arweave
```

#### Benefits
- **<100ms latency worldwide**
- **GDPR compliance** (EU data residency)
- **99.99% uptime** with failover

**Estimated Effort:** 3-4 weeks

---

## TIER 5: User Experience Enhancements

### 5.1 Progressive Web App (PWA) 📱

**Status:** ❌ Not Implemented
**Priority:** MEDIUM

#### Features
- Offline support
- Push notifications for verification status
- Native camera access for document scanning
- Add to home screen (install as app)

#### Implementation
```typescript
// next.config.js
const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true
});

module.exports = withPWA({
  // Next.js config
});
```

```json
// public/manifest.json
{
  "name": "VerifyOnce",
  "short_name": "VerifyOnce",
  "description": "Universal Identity Verification",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#000000",
  "theme_color": "#000000",
  "icons": [...]
}
```

**Estimated Effort:** 1 week

---

### 5.2 OCR & Auto-Fill 🔍

**Status:** ❌ Not Implemented
**Priority:** MEDIUM

**Current:** Users manually enter data
**Add:** Extract data from ID documents

```typescript
import Tesseract from 'tesseract.js';

async function extractIDData(image: File): Promise<ExtractedData> {
  const { data: { text } } = await Tesseract.recognize(image, 'eng');

  // Parse text to extract fields
  return {
    fullName: extractName(text),
    dateOfBirth: extractDOB(text),
    documentNumber: extractNumber(text),
    expiryDate: extractExpiry(text),
    address: extractAddress(text)
  };
}

// Pre-fill form, user just confirms
```

**Tools:**
- Tesseract.js (free, open-source)
- Google Cloud Vision API
- AWS Textract

**Estimated Effort:** 3-4 days

---

### 5.3 Multi-Language Support (i18n) 🌐

**Status:** ❌ Not Implemented
**Priority:** MEDIUM

**Current:** English only
**Goal:** Top 5 languages by crypto adoption

#### Languages
1. English (done)
2. Chinese (Simplified)
3. Spanish
4. Russian
5. Japanese

#### Implementation
```bash
npm install next-intl
```

```typescript
import { useTranslations } from 'next-intl';

export default function VerificationPage() {
  const t = useTranslations('verification');

  return <h1>{t('title')}</h1>;
}
```

```json
// messages/en.json
{
  "verification": {
    "title": "Verify Your Identity"
  }
}

// messages/zh.json
{
  "verification": {
    "title": "验证您的身份"
  }
}
```

**ROI:** Unlock international markets (95% of world doesn't speak English)

**Estimated Effort:** 2 weeks (initial setup + 1 language)

---

## TIER 6: Blockchain/Web3 Features

### 6.1 Multi-Chain Support ⛓️

**Status:** ❌ Not Implemented
**Priority:** HIGH

**Current:** Solana only
**Add:** Ethereum, Polygon, Arbitrum, Base

#### Why
- **Ethereum has 10x more users** than Solana
- Different chains for different use cases
- Attestations portable across ecosystems

#### Attestation Standards
- **Ethereum:** EAS (Ethereum Attestation Service)
- **Solana:** SAS (Solana Attestation Service)
- **Polygon:** EAS (EVM compatible)
- **Arbitrum:** EAS
- **Base:** EAS

#### Implementation
```prisma
model Attestation {
  // ... existing fields
  chain           Chain
  contractAddress String?  // For EVM chains
}

enum Chain {
  SOLANA
  ETHEREUM
  POLYGON
  ARBITRUM
  BASE
  OPTIMISM
}
```

```typescript
// lib/blockchain/chain-selector.service.ts
export class ChainSelector {
  selectChain(user: User): Chain {
    // If user has Ethereum wallet, use Ethereum
    if (user.walletAddress?.startsWith('0x')) {
      return Chain.ETHEREUM;
    }

    // Default to Solana
    return Chain.SOLANA;
  }
}
```

**Estimated Effort:** 2-3 weeks

---

### 6.2 Verifiable Credentials (W3C Standard) 📜

**Status:** ❌ Not Implemented
**Priority:** MEDIUM

**Current:** Proprietary attestation format
**Add:** W3C Verifiable Credentials for interoperability

#### W3C VC Format
```json
{
  "@context": ["https://www.w3.org/2018/credentials/v1"],
  "type": ["VerifiableCredential", "KYCCredential"],
  "issuer": "did:web:verifyonce.com",
  "issuanceDate": "2025-01-01T00:00:00Z",
  "expirationDate": "2030-01-01T00:00:00Z",
  "credentialSubject": {
    "id": "did:ethr:0x...",
    "kycLevel": "ENHANCED",
    "jurisdiction": "US",
    "ageOver18": true
  },
  "proof": {
    "type": "EcdsaSecp256k1Signature2019",
    "created": "2025-01-01T00:00:00Z",
    "proofPurpose": "assertionMethod",
    "verificationMethod": "did:web:verifyonce.com#key-1",
    "jws": "eyJhbGc..."
  }
}
```

#### Benefits
- Industry standard
- Works with W3C DID infrastructure
- Self-sovereign identity (SSI) compatible
- Future-proof

**Estimated Effort:** 4-5 weeks

---

### 6.3 Soulbound Tokens (SBTs) 🏆

**Status:** ❌ Not Implemented
**Priority:** LOW

**Concept:** Non-transferable NFTs representing identity

#### Use Cases
- Reputation scores
- Credential badges
- Access tokens (can't be sold)

#### Implementation
```solidity
// Ethereum: ERC-5192 (Minimal Soulbound Token)
contract VerifyOnceSBT is ERC5192 {
  function _beforeTokenTransfer(...) {
    require(to == address(0), "Soulbound: non-transferable");
  }
}
```

**Metadata:**
```json
{
  "name": "VerifyOnce Enhanced KYC",
  "image": "ipfs://...",
  "attributes": [
    { "trait_type": "Level", "value": "Enhanced" },
    { "trait_type": "Verified Date", "value": "2025-01-01" },
    { "trait_type": "Jurisdiction", "value": "United States" }
  ]
}
```

**Estimated Effort:** 3-4 weeks

---

## TIER 7: Analytics & Business Intelligence

### 7.1 Partner Analytics Dashboard 📈

**Status:** ❌ Not Implemented
**Priority:** MEDIUM

For B2B customers who integrate your API:

#### Metrics
- Verifications requested
- Success/failure rates
- Average time to verification
- Cost per verification
- Geographic distribution
- Fraud rate
- User drop-off points

#### Export
- CSV/Excel reports
- PDF compliance reports
- API access to analytics

**Estimated Effort:** 5-7 days

---

### 7.2 Internal Business Intelligence 💡

**Status:** ❌ Not Implemented
**Priority:** MEDIUM

#### Metrics to Track
```typescript
// Daily metrics
- New signups (crypto vs mainstream)
- Verifications started/completed
- Revenue (by tier, by segment)
- Average verification time
- Success rate (by provider, by country)
- Churn rate
- LTV (Lifetime Value)
- CAC (Customer Acquisition Cost)
- Margins (by tier)

// Cohort analysis
- Week 1 retention
- Month 1 retention
- Verification → Re-verification rate

// Funnel analysis
- Landing page → Signup: X%
- Signup → Start verification: X%
- Start → Complete: X%
- Complete → Share attestation: X%
```

#### Tools
- **Posthog** (product analytics)
- **Mixpanel** (user behavior)
- **Custom dashboard** (Tremor + React)

**Estimated Effort:** 3-4 weeks

---

# PART II: MISSING IMPLEMENTATION DETAILS

## 8. Missing UI Components & Pages

## 1. Missing UI Components & Pages

### 1.1 Attestation Dashboard

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Location:** `/app/attestations/page.tsx`

**Description:**
Comprehensive dashboard for users to view, manage, and share their Solana attestations.

**Required Features:**
- View all active attestations
- Attestation details (level, jurisdiction, expiry date, on-chain hash)
- Visual status indicators (active, expiring soon, expired, revoked)
- Filter by verification level (BASIC, ENHANCED, INSTITUTIONAL)
- Share attestation functionality
- Revoke attestation with confirmation modal
- Download attestation as PDF/JSON
- QR code display for each attestation

**Components to Create:**
```
components/attestations/
├── AttestationCard.tsx           # Individual attestation display
├── AttestationList.tsx           # List view with filters
├── AttestationDetails.tsx        # Detailed view with metadata
├── ShareAttestationModal.tsx     # Share via QR, deep link, or email
├── RevokeConfirmationModal.tsx   # Confirm revocation
└── AttestationTimeline.tsx       # History and status changes
```

**API Endpoints Required:**
```typescript
GET    /api/attestations                 // List user attestations
GET    /api/attestations/:id             // Get attestation details
POST   /api/attestations/:id/revoke      // Revoke attestation
GET    /api/attestations/:id/qr-code     // Generate QR code
POST   /api/attestations/:id/share       // Create share link
GET    /api/attestations/:id/verify      // Verify attestation authenticity
```

**Estimated Effort:** 3-5 days

---

### 1.2 QR Code Viewer/Generator

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Location:** `components/attestations/QRCodeViewer.tsx`

**Description:**
Generate and display QR codes for easy attestation sharing with third-party applications.

**Required Features:**
- Generate QR code from attestation ID
- Customizable size and error correction
- Download QR code as PNG/SVG
- Deep link generation for mobile apps
- Expirable share links (e.g., valid for 7 days)
- Track QR code scans (analytics)

**Implementation:**
```typescript
import QRCode from 'qrcode';

interface QRCodeViewerProps {
  attestationId: string;
  size?: number;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  includeDeepLink?: boolean;
  expiresIn?: number; // days
}

// Generate QR code data:
{
  "type": "verifyonce_attestation",
  "version": "1.0",
  "attestation_id": "att_xyz123",
  "verify_url": "https://verifyonce.com/verify/att_xyz123",
  "expires_at": "2025-11-01T00:00:00Z",
  "signature": "0x..." // HMAC signature for integrity
}
```

**Dependencies:**
```json
{
  "qrcode": "^1.5.3",
  "qrcode.react": "^4.1.0"
}
```

**Estimated Effort:** 1-2 days

---

### 1.3 Document Viewer with Decryption

**Status:** ⚠️ Partial (Upload exists, viewer missing)
**Priority:** MEDIUM
**Location:** `components/documents/DocumentViewer.tsx`

**Description:**
Secure document viewer that decrypts and displays uploaded documents.

**Required Features:**
- Decrypt documents on-demand (not stored in plaintext in browser)
- PDF viewer with zoom/pagination
- Image viewer with zoom/pan
- Watermark overlay with user info
- Download original file (requires re-authentication)
- Disable screenshot/screen capture (best effort)
- Audit log entry on document view

**Implementation:**
```typescript
interface DocumentViewerProps {
  documentId: string;
  encryptedData: string;
  encryptionKey: string;
  mimeType: string;
  watermark?: string;
}

// Security considerations:
- Decrypt in Web Worker to avoid blocking main thread
- Clear decrypted data from memory after viewing
- Use Content Security Policy (CSP) to prevent exfiltration
- Log all document views to audit trail
```

**Dependencies:**
```json
{
  "react-pdf": "^9.1.1",
  "pdfjs-dist": "^4.9.155",
  "watermarkjs": "^2.1.1"
}
```

**Estimated Effort:** 3-4 days

---

### 1.4 Sharing Interface (Share Attestations with Apps)

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Location:** `components/attestations/ShareInterface.tsx`

**Description:**
User-friendly interface for sharing attestations with third-party applications via QR code, deep link, or direct integration.

**Required Features:**
- Share via QR code (mobile scanning)
- Share via deep link (copy/paste or email)
- Selective disclosure (choose which fields to share)
- Expirable share links
- Revoke shared access
- View sharing history (who, when, what)
- Third-party app verification (show app name, logo, permissions requested)

**User Flow:**
1. User selects attestation to share
2. UI shows which app is requesting verification (if coming from OAuth flow)
3. User selects disclosure level:
   - **Minimal**: Only KYC level + jurisdiction
   - **Standard**: + Age verification + AML status
   - **Full**: All attestation data
4. User sets expiry (1 day, 7 days, 30 days, custom, never)
5. System generates share link/QR code
6. User shares via chosen method

**Database Schema:**
```prisma
// Already exists in schema.prisma
model AttestationShare {
  id             String    @id @default(cuid())
  attestationId  String
  sharedWith     String    // Wallet address or app identifier
  appName        String?
  accessType     String    // 'read', 'verify'
  dataFields     Json?     // Selective disclosure fields
  expiresAt      DateTime?
  revokedAt      DateTime?
  isActive       Boolean   @default(true)
  accessCount    Int       @default(0)
  lastAccessedAt DateTime?
  createdAt      DateTime  @default(now())

  attestation    Attestation @relation(fields: [attestationId], references: [id])
}
```

**API Endpoints:**
```typescript
POST   /api/attestations/:id/share       // Create share
GET    /api/attestations/:id/shares      // List shares for attestation
DELETE /api/attestations/:id/shares/:shareId  // Revoke share
GET    /api/verify/:shareId              // Public verification endpoint
```

**Estimated Effort:** 4-5 days

---

### 1.5 Admin Panel for Manual Verification Review

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Location:** `/app/admin/*`

**Description:**
Internal admin dashboard for staff to manually review verifications that failed automated checks or require additional scrutiny.

**Required Features:**

**Review Queue:**
- Pending verifications requiring manual review
- Filter by risk level (LOW, MEDIUM, HIGH, CRITICAL)
- Sort by submission date, deadline, priority
- SLA countdown timers (30-day GDPR deadline)
- Assign to reviewer
- Bulk actions (approve/reject multiple)

**Verification Details:**
- User profile and history
- Uploaded documents (side-by-side view)
- Stripe Identity results
- AML screening results (when implemented)
- Risk score and signals
- Fraud detection alerts (when implemented)
- Audit trail (all actions taken)

**Actions:**
- Approve verification
- Reject with reason (dropdown + custom text)
- Request additional documents
- Flag for further investigation
- Escalate to senior reviewer
- Add internal notes (not visible to user)

**Analytics Dashboard:**
- Verifications per day/week/month
- Success/rejection rates
- Average review time
- Reviewer performance metrics
- Fraud detection accuracy
- Cost per verification by tier

**File Structure:**
```
app/admin/
├── layout.tsx                    # Admin layout with nav
├── page.tsx                      # Dashboard overview
├── review-queue/
│   ├── page.tsx                  # Pending reviews list
│   └── [id]/page.tsx            # Individual review
├── disputes/
│   ├── page.tsx                  # User appeals list
│   └── [id]/page.tsx            # Dispute details
├── users/
│   ├── page.tsx                  # User search
│   └── [id]/page.tsx            # User deep dive
├── analytics/
│   ├── page.tsx                  # Business metrics
│   ├── fraud/page.tsx           # Fraud analytics
│   └── compliance/page.tsx      # Compliance reports
└── settings/
    ├── page.tsx                  # Admin settings
    └── reviewers/page.tsx        # Manage reviewers
```

**Components:**
```
components/admin/
├── ReviewCard.tsx                # Verification card in queue
├── ReviewDetails.tsx             # Full verification view
├── DocumentComparison.tsx        # Side-by-side doc viewer
├── ApproveRejectModal.tsx        # Action confirmation
├── AssignReviewerDropdown.tsx   # Assign to staff
├── InternalNotesPanel.tsx       # Staff notes
├── RiskScoreIndicator.tsx       # Visual risk score
├── SLATimer.tsx                  # Countdown to deadline
└── AuditTrail.tsx               # Action history
```

**Access Control:**
```prisma
enum Role {
  USER
  REVIEWER       // Can approve/reject verifications
  ADMIN          // Full access to admin panel
  SUPER_ADMIN    // Can manage reviewers and settings
}

model User {
  // ... existing fields
  role           Role     @default(USER)
  assignedReviews Verification[] @relation("AssignedReviewer")
}
```

**API Endpoints:**
```typescript
// Review queue
GET    /api/admin/verifications              // List pending reviews
GET    /api/admin/verifications/:id          // Get review details
POST   /api/admin/verifications/:id/approve  // Approve
POST   /api/admin/verifications/:id/reject   // Reject
POST   /api/admin/verifications/:id/assign   // Assign reviewer
POST   /api/admin/verifications/:id/notes    // Add note

// Analytics
GET    /api/admin/analytics/overview         // Dashboard metrics
GET    /api/admin/analytics/fraud            // Fraud stats
GET    /api/admin/analytics/compliance       // Compliance reports

// User management
GET    /api/admin/users                      // Search users
GET    /api/admin/users/:id                  // User details
POST   /api/admin/users/:id/flag             // Flag suspicious user
```

**Estimated Effort:** 10-14 days

---

### 1.6 Risk Assessment Dashboard

**Status:** ❌ Not Implemented
**Priority:** MEDIUM
**Location:** `/app/admin/risk/page.tsx`

**Description:**
Real-time risk monitoring dashboard showing fraud signals, AML alerts, and high-risk users.

**Required Features:**
- Real-time risk score distribution
- Active alerts requiring attention
- Geographic heat map of high-risk regions
- Trending fraud patterns
- Risk score breakdown by factor
- Historical risk trends
- Exportable reports for compliance

**Estimated Effort:** 5-7 days

---

### 1.7 GDPR Data Export UI

**Status:** ⚠️ Backend ready, UI missing
**Priority:** MEDIUM (GDPR requirement)
**Location:** `/app/profile/data-rights/page.tsx`

**Description:**
User-facing interface to exercise GDPR rights (access, portability, erasure).

**Required Features:**

**Data Access Request:**
- User requests all personal data
- System generates comprehensive JSON/CSV export
- Includes: profile, verifications, documents, attestations, consent history, audit logs
- Delivered via secure download link (expires in 7 days)
- Email notification when ready

**Data Portability:**
- Export in machine-readable format (JSON)
- Includes all data necessary to move to another service
- Compatible with industry standards

**Right to Erasure:**
- User requests account deletion
- Confirmation modal with consequences explained
- Grace period (14 days to cancel)
- Anonymize data that must be retained for compliance (7-year AML retention)
- Complete deletion of biometric data (BIPA compliance)
- Email confirmation when complete

**Request Status Tracking:**
- View submitted requests
- Track processing status
- Estimated completion time
- Download results when ready

**File Structure:**
```
app/profile/data-rights/
├── page.tsx                      # Data rights overview
├── access/page.tsx               # Request data access
├── portability/page.tsx          # Export data
├── erasure/page.tsx              # Delete account
└── requests/[id]/page.tsx        # Request status
```

**API Endpoints:**
```typescript
POST   /api/data-rights/access           // Request data access
POST   /api/data-rights/portability      // Request export
POST   /api/data-rights/erasure          // Request deletion
GET    /api/data-rights/requests         // List user's requests
GET    /api/data-rights/requests/:id     // Request status
GET    /api/data-rights/download/:id     // Download export
```

**Estimated Effort:** 4-5 days

---

## 2. Arweave/IPFS Integration

### 2.1 Permanent Document Storage

**Status:** ⚠️ Placeholder in `lib/services/storage.service.ts`
**Priority:** HIGH
**Location:** `lib/services/arweave.service.ts`

**Description:**
Integrate Arweave for permanent, tamper-proof document storage with blockchain verification.

**Current Gap:**
```typescript
// storage.service.ts line 45-47
async uploadToArweave(encryptedData: Buffer): Promise<string> {
  // TODO: Implement Arweave upload
  throw new Error('Arweave upload not yet implemented');
}
```

**Implementation Requirements:**

**Arweave Client Setup:**
```typescript
// lib/arweave/client.ts
import Arweave from 'arweave';
import { JWKInterface } from 'arweave/node/lib/wallet';

export class ArweaveClient {
  private arweave: Arweave;
  private wallet: JWKInterface;

  constructor() {
    this.arweave = Arweave.init({
      host: process.env.ARWEAVE_HOST || 'arweave.net',
      port: 443,
      protocol: 'https'
    });

    // Load wallet from environment
    this.wallet = JSON.parse(process.env.ARWEAVE_WALLET_KEY!);
  }

  async uploadDocument(
    data: Buffer,
    metadata: DocumentMetadata
  ): Promise<ArweaveUploadResult> {
    const transaction = await this.arweave.createTransaction({
      data: data
    }, this.wallet);

    // Add tags for searchability
    transaction.addTag('App-Name', 'VerifyOnce');
    transaction.addTag('Content-Type', metadata.mimeType);
    transaction.addTag('Document-Type', metadata.documentType);
    transaction.addTag('User-ID', metadata.userId);
    transaction.addTag('Encrypted', 'true');
    transaction.addTag('Upload-Timestamp', Date.now().toString());

    await this.arweave.transactions.sign(transaction, this.wallet);
    const uploader = await this.arweave.transactions.getUploader(transaction);

    while (!uploader.isComplete) {
      await uploader.uploadChunk();
      console.log(`${uploader.pctComplete}% complete`);
    }

    return {
      transactionId: transaction.id,
      url: `https://arweave.net/${transaction.id}`,
      timestamp: Date.now(),
      cost: await this.calculateCost(data.length)
    };
  }

  async retrieveDocument(transactionId: string): Promise<Buffer> {
    const data = await this.arweave.transactions.getData(
      transactionId,
      { decode: true, string: false }
    );
    return Buffer.from(data);
  }

  async verifyDocument(transactionId: string): Promise<boolean> {
    const status = await this.arweave.transactions.getStatus(transactionId);
    return status.confirmed;
  }

  private async calculateCost(byteSize: number): Promise<number> {
    const winston = await this.arweave.transactions.getPrice(byteSize);
    const ar = this.arweave.ar.winstonToAr(winston);
    return parseFloat(ar);
  }

  async getBalance(): Promise<number> {
    const address = await this.arweave.wallets.jwkToAddress(this.wallet);
    const winston = await this.arweave.wallets.getBalance(address);
    return parseFloat(this.arweave.ar.winstonToAr(winston));
  }
}
```

**Storage Service Integration:**
```typescript
// lib/services/storage.service.ts (update)
import { ArweaveClient } from '@/lib/arweave/client';

export class StorageService {
  private arweaveClient: ArweaveClient;

  constructor() {
    this.arweaveClient = new ArweaveClient();
  }

  async storeDocument(
    userId: string,
    file: File,
    documentType: DocumentType,
    verificationId: string
  ): Promise<StoredDocument> {
    // 1. Encrypt document
    const encrypted = await this.encryptionService.encryptDocument(
      await file.arrayBuffer(),
      userId
    );

    // 2. Upload to Arweave
    const arweaveResult = await this.arweaveClient.uploadDocument(
      encrypted.encryptedData,
      {
        userId,
        documentType,
        mimeType: file.type,
        verificationId
      }
    );

    // 3. Store metadata in database
    const document = await this.documentRepository.create({
      userId,
      verificationId,
      documentType,
      title: file.name,
      fileHash: arweaveResult.transactionId,
      fileSize: file.size,
      mimeType: file.type,
      encrypted: true,
      encryptionKeyEncrypted: encrypted.encryptedKey,
      encryptionIv: encrypted.iv,
      encryptionTag: encrypted.tag
    });

    // 4. Log to audit trail
    await this.auditService.log({
      userId,
      action: AuditAction.DOCUMENT_UPLOADED,
      resourceType: 'document',
      resourceId: document.id,
      metadata: {
        arweaveId: arweaveResult.transactionId,
        cost: arweaveResult.cost,
        documentType
      }
    });

    return {
      documentId: document.id,
      arweaveId: arweaveResult.transactionId,
      arweaveUrl: arweaveResult.url,
      storageCost: arweaveResult.cost
    };
  }

  async retrieveDocument(documentId: string, userId: string): Promise<Buffer> {
    // 1. Fetch document metadata from database
    const document = await this.documentRepository.findById(documentId);

    if (!document || document.userId !== userId) {
      throw new Error('Document not found or access denied');
    }

    // 2. Retrieve encrypted data from Arweave
    const encryptedData = await this.arweaveClient.retrieveDocument(
      document.fileHash
    );

    // 3. Decrypt document
    const decrypted = await this.encryptionService.decryptDocument(
      encryptedData,
      document.encryptionKeyEncrypted,
      document.encryptionIv,
      document.encryptionTag
    );

    // 4. Log access
    await this.auditService.log({
      userId,
      action: AuditAction.DOCUMENT_VIEWED,
      resourceType: 'document',
      resourceId: documentId
    });

    return decrypted;
  }
}
```

**Environment Variables:**
```bash
# .env
ARWEAVE_HOST=arweave.net
ARWEAVE_WALLET_KEY={"kty":"RSA","n":"...","e":"...","d":"..."}  # JSON Web Key
ARWEAVE_GATEWAY_URL=https://arweave.net

# Development: Use ArLocal (local Arweave testnet)
# ARWEAVE_HOST=localhost
# ARWEAVE_PORT=1984
# ARWEAVE_PROTOCOL=http
```

**Dependencies:**
```json
{
  "arweave": "^1.15.1",
  "arlocal": "^1.1.68"  // For local testing
}
```

**Cost Management:**
- Monitor Arweave wallet balance
- Alert when balance < $100
- Track storage costs per document
- Calculate ROI (storage cost vs verification price)

**Estimated Effort:** 5-7 days

---

### 2.2 IPFS Integration (Alternative/Backup)

**Status:** ❌ Not Implemented
**Priority:** MEDIUM
**Location:** `lib/ipfs/client.ts`

**Description:**
IPFS as alternative decentralized storage option with lower costs but less permanence than Arweave.

**Use Cases:**
- Temporary document storage (e.g., documents pending verification)
- Backup for Arweave
- Lower-cost option for Basic tier users
- Faster retrieval times via IPFS gateways

**Implementation:**
```typescript
// lib/ipfs/client.ts
import { create, IPFSHTTPClient } from 'ipfs-http-client';
import { CID } from 'multiformats/cid';

export class IPFSClient {
  private client: IPFSHTTPClient;

  constructor() {
    // Use Pinata, Infura, or self-hosted IPFS node
    this.client = create({
      host: process.env.IPFS_HOST || 'ipfs.infura.io',
      port: 5001,
      protocol: 'https',
      headers: {
        authorization: `Basic ${Buffer.from(
          process.env.IPFS_PROJECT_ID + ':' + process.env.IPFS_PROJECT_SECRET
        ).toString('base64')}`
      }
    });
  }

  async uploadDocument(data: Buffer): Promise<IPFSUploadResult> {
    const result = await this.client.add(data, {
      pin: true,  // Pin to prevent garbage collection
      cidVersion: 1
    });

    return {
      cid: result.cid.toString(),
      path: result.path,
      size: result.size,
      url: `https://ipfs.io/ipfs/${result.cid.toString()}`
    };
  }

  async retrieveDocument(cid: string): Promise<Buffer> {
    const chunks: Uint8Array[] = [];

    for await (const chunk of this.client.cat(cid)) {
      chunks.push(chunk);
    }

    return Buffer.concat(chunks);
  }

  async pinDocument(cid: string): Promise<void> {
    await this.client.pin.add(cid);
  }

  async unpinDocument(cid: string): Promise<void> {
    await this.client.pin.rm(cid);
  }
}
```

**Pinning Services:**
- **Pinata** (recommended): $20/month for 1TB + 100GB bandwidth
- **Infura**: $50/month for 5GB storage + 30GB bandwidth
- **Web3.Storage**: Free tier available
- **Self-hosted**: IPFS node + Cloudflare gateway

**Estimated Effort:** 3-4 days

---

## 3. Advanced Privacy & Security

### 3.1 Zero-Knowledge Proofs for Selective Disclosure

**Status:** ❌ Not Implemented
**Priority:** MEDIUM (Advanced feature)
**Location:** `lib/zkp/`

**Description:**
Implement zero-knowledge proofs to allow users to prove specific claims (e.g., "I'm over 21") without revealing underlying data.

**Use Cases:**
- Age verification without revealing exact birth date
- Jurisdiction verification without revealing full address
- KYC level proof without revealing identity documents
- AML compliance proof without revealing transaction history

**Technology Options:**

**Option 1: ZK-SNARKs (Recommended)**
```typescript
// Using snarkjs + circom
import { groth16 } from 'snarkjs';

// Circuit: Prove age > 21 without revealing birth date
// circuit.circom
/*
template AgeVerification() {
  signal input birthDate;      // Private
  signal input currentDate;    // Public
  signal input minAge;         // Public (21)
  signal output valid;

  signal age;
  age <== (currentDate - birthDate) / 365;

  valid <== age >= minAge;
}
*/

export class ZKProofService {
  async generateAgeProof(
    birthDate: Date,
    minAge: number
  ): Promise<ZKProof> {
    const input = {
      birthDate: birthDate.getTime(),
      currentDate: Date.now(),
      minAge: minAge * 365 * 24 * 60 * 60 * 1000
    };

    const { proof, publicSignals } = await groth16.fullProve(
      input,
      'circuits/age_verification.wasm',
      'circuits/age_verification_final.zkey'
    );

    return { proof, publicSignals };
  }

  async verifyAgeProof(proof: ZKProof): Promise<boolean> {
    const vKey = await fetch('circuits/verification_key.json').then(r => r.json());
    return await groth16.verify(vKey, proof.publicSignals, proof.proof);
  }
}
```

**Option 2: Merkle Tree Proofs (Simpler)**
```typescript
// Prove you're in a set of verified users without revealing which one
import { MerkleTree } from 'merkletreejs';
import { keccak256 } from 'ethers';

export class MerkleProofService {
  async generateVerificationProof(
    userId: string,
    verifiedUsers: string[]
  ): Promise<MerkleProof> {
    const leaves = verifiedUsers.map(id => keccak256(id));
    const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
    const leaf = keccak256(userId);
    const proof = tree.getProof(leaf);
    const root = tree.getRoot().toString('hex');

    return { proof, root, leaf };
  }

  verifyProof(merkleProof: MerkleProof): boolean {
    const tree = new MerkleTree([], keccak256, { sortPairs: true });
    return tree.verify(
      merkleProof.proof,
      merkleProof.leaf,
      merkleProof.root
    );
  }
}
```

**Integration with Attestations:**
```prisma
model ZKProof {
  id              String   @id @default(cuid())
  attestationId   String
  proofType       ProofType // AGE_VERIFICATION, JURISDICTION, KYC_LEVEL
  proof           Json      // ZK proof data
  publicSignals   Json      // Public inputs
  createdAt       DateTime @default(now())

  attestation     Attestation @relation(fields: [attestationId], references: [id])
}

enum ProofType {
  AGE_VERIFICATION
  JURISDICTION
  KYC_LEVEL
  AML_COMPLIANCE
}
```

**Dependencies:**
```json
{
  "snarkjs": "^0.7.5",
  "circomlib": "^2.0.5",
  "merkletreejs": "^0.4.0"
}
```

**Estimated Effort:** 10-14 days (complex cryptography)

---

### 3.2 Selective Disclosure UI

**Status:** ❌ Not Implemented
**Priority:** MEDIUM
**Location:** `components/attestations/SelectiveDisclosure.tsx`

**Description:**
User interface for choosing which attestation fields to reveal when sharing.

**User Flow:**
1. User initiates share
2. UI shows all available fields with toggle switches
3. User selects which fields to reveal
4. System generates proof for selected fields
5. Share link contains only selected fields

**Implementation:**
```typescript
interface SelectiveDisclosureProps {
  attestation: Attestation;
  onShare: (selectedFields: string[]) => void;
}

const availableFields = [
  { key: 'kycLevel', label: 'KYC Level', description: 'Your verification tier' },
  { key: 'jurisdiction', label: 'Country', description: 'Your country of residence' },
  { key: 'ageOver18', label: 'Age 18+', description: 'Prove you are over 18' },
  { key: 'ageOver21', label: 'Age 21+', description: 'Prove you are over 21' },
  { key: 'amlCompliant', label: 'AML Status', description: 'AML screening result' },
  { key: 'riskScore', label: 'Risk Score', description: 'Compliance risk score' },
  { key: 'biometricVerified', label: 'Biometric', description: 'Face verification status' }
];

// User selects: kycLevel, jurisdiction, ageOver21
// Generated share contains ONLY those fields
```

**Estimated Effort:** 3-4 days

---

### 3.3 Hardware Security Module (HSM) Integration

**Status:** ❌ Not Implemented
**Priority:** LOW (Enterprise only)
**Location:** `lib/security/hsm.service.ts`

**Description:**
Integrate with AWS CloudHSM or similar for enterprise-grade key management.

**Current:** Encryption keys stored in environment variables
**Goal:** Keys stored in tamper-proof hardware

**Use Cases:**
- Institutional tier customers requiring FIPS 140-2 Level 3 compliance
- Multi-tenant key isolation
- Auditable key usage

**Implementation:**
```typescript
import { KMSClient, EncryptCommand, DecryptCommand } from '@aws-sdk/client-kms';

export class HSMService {
  private kmsClient: KMSClient;

  constructor() {
    this.kmsClient = new KMSClient({ region: process.env.AWS_REGION });
  }

  async encryptWithHSM(data: Buffer, keyId: string): Promise<Buffer> {
    const command = new EncryptCommand({
      KeyId: keyId,
      Plaintext: data
    });

    const response = await this.kmsClient.send(command);
    return Buffer.from(response.CiphertextBlob!);
  }

  async decryptWithHSM(encryptedData: Buffer, keyId: string): Promise<Buffer> {
    const command = new DecryptCommand({
      KeyId: keyId,
      CiphertextBlob: encryptedData
    });

    const response = await this.kmsClient.send(command);
    return Buffer.from(response.Plaintext!);
  }
}
```

**Estimated Effort:** 5-7 days

---

### 3.4 Multi-Signature Wallet Support

**Status:** ❌ Not Implemented
**Priority:** LOW
**Location:** `lib/solana/multisig.service.ts`

**Description:**
Support for multi-signature wallets for institutional customers requiring multiple approvals.

**Use Case:**
- Enterprise customer wants 2-of-3 approval for attestation issuance
- Compliance requires dual control

**Implementation:**
```typescript
// Using Squads Protocol (Solana multisig)
import { Squads } from '@sqds/sdk';

export class MultisigService {
  async createMultisigAttestation(
    attestationData: AttestationData,
    multisigPDA: PublicKey,
    requiredSigners: number
  ): Promise<Transaction> {
    // Create transaction that requires M-of-N signatures
    // Wait for required approvals before execution
  }
}
```

**Estimated Effort:** 7-10 days

---

## 4. Blockchain Operations

### 4.1 Complete Solana Attestation Service (SAS) Integration

**Status:** ⚠️ Placeholder implementation
**Priority:** CRITICAL
**Location:** `lib/solana/sas-client.ts`

**Current State:**
```typescript
// Lines 34-92 contain placeholder functions
async createAttestation(...): Promise<AttestationResult> {
  throw new Error('SAS SDK integration pending - waiting for program deployment');
}

async verifyAttestation(...): Promise<boolean> {
  throw new Error('SAS SDK integration pending');
}

async revokeAttestation(...): Promise<RevokeResult> {
  throw new Error('SAS SDK integration pending');
}
```

**Required Implementation:**

**Step 1: Deploy SAS Program**
```bash
# Clone Solana Attestation Service
git clone https://github.com/identity-com/sol-did
cd sol-did/attestation-service

# Build and deploy
anchor build
anchor deploy --provider.cluster devnet

# Note program ID for .env
SOLANA_SAS_PROGRAM_ID=...
```

**Step 2: Implement SAS Client**
```typescript
// lib/solana/sas-client.ts
import {
  createAttestation,
  updateAttestation,
  revokeAttestation,
  getAttestation
} from '@identity.com/sol-did-client';
import { Connection, PublicKey, Transaction } from '@solana/web3.js';

export class SASClient {
  private connection: Connection;
  private programId: PublicKey;
  private issuerKeypair: Keypair;

  constructor() {
    this.connection = new Connection(
      process.env.SOLANA_RPC_URL!,
      'confirmed'
    );
    this.programId = new PublicKey(process.env.SOLANA_SAS_PROGRAM_ID!);
    this.issuerKeypair = Keypair.fromSecretKey(
      Buffer.from(JSON.parse(process.env.SOLANA_ISSUER_PRIVATE_KEY!))
    );
  }

  async createAttestation(
    userWalletAddress: string,
    verificationData: KYCVerificationData
  ): Promise<AttestationResult> {
    const holderPubkey = new PublicKey(userWalletAddress);

    // Define attestation schema
    const attestationData = {
      schema: KYC_SCHEMA_ID,
      data: {
        kycLevel: verificationData.level,
        jurisdiction: verificationData.jurisdiction,
        amlCompliant: verificationData.amlCompliant,
        riskScore: verificationData.riskScore,
        biometricVerified: verificationData.biometricVerified,
        verifiedAt: Date.now(),
        expiresAt: this.calculateExpiry(verificationData.level)
      }
    };

    // Create attestation instruction
    const instruction = await createAttestation(
      this.programId,
      this.issuerKeypair.publicKey,
      holderPubkey,
      attestationData
    );

    // Build and send transaction
    const transaction = new Transaction().add(instruction);
    const signature = await this.connection.sendTransaction(
      transaction,
      [this.issuerKeypair],
      { skipPreflight: false }
    );

    await this.connection.confirmTransaction(signature, 'confirmed');

    // Derive attestation PDA
    const [attestationPDA] = await PublicKey.findProgramAddress(
      [
        Buffer.from('attestation'),
        this.issuerKeypair.publicKey.toBuffer(),
        holderPubkey.toBuffer(),
        Buffer.from(KYC_SCHEMA_ID)
      ],
      this.programId
    );

    return {
      attestationId: attestationPDA.toString(),
      transactionSignature: signature,
      attestationHash: hashAttestationData(attestationData),
      explorer: `https://explorer.solana.com/tx/${signature}?cluster=devnet`
    };
  }

  async verifyAttestation(attestationId: string): Promise<AttestationVerification> {
    const attestationPDA = new PublicKey(attestationId);
    const attestation = await getAttestation(this.connection, attestationPDA);

    if (!attestation) {
      return { valid: false, reason: 'Attestation not found' };
    }

    // Verify attestation is not revoked
    if (attestation.revoked) {
      return { valid: false, reason: 'Attestation revoked' };
    }

    // Verify not expired
    if (attestation.expiresAt < Date.now()) {
      return { valid: false, reason: 'Attestation expired' };
    }

    // Verify issuer signature
    const isValidSignature = await this.verifySignature(
      attestation.data,
      attestation.signature,
      attestation.issuer
    );

    if (!isValidSignature) {
      return { valid: false, reason: 'Invalid signature' };
    }

    return {
      valid: true,
      attestation: {
        id: attestationId,
        issuer: attestation.issuer.toString(),
        holder: attestation.holder.toString(),
        data: attestation.data,
        issuedAt: attestation.issuedAt,
        expiresAt: attestation.expiresAt
      }
    };
  }

  async revokeAttestation(attestationId: string, reason: string): Promise<RevokeResult> {
    const attestationPDA = new PublicKey(attestationId);

    const instruction = await revokeAttestation(
      this.programId,
      this.issuerKeypair.publicKey,
      attestationPDA,
      reason
    );

    const transaction = new Transaction().add(instruction);
    const signature = await this.connection.sendTransaction(
      transaction,
      [this.issuerKeypair]
    );

    await this.connection.confirmTransaction(signature, 'confirmed');

    return {
      success: true,
      transactionSignature: signature,
      revokedAt: Date.now(),
      reason
    };
  }

  async updateAttestation(
    attestationId: string,
    updates: Partial<AttestationData>
  ): Promise<UpdateResult> {
    // Update mutable fields (e.g., risk score after re-screening)
    const attestationPDA = new PublicKey(attestationId);

    const instruction = await updateAttestation(
      this.programId,
      this.issuerKeypair.publicKey,
      attestationPDA,
      updates
    );

    const transaction = new Transaction().add(instruction);
    const signature = await this.connection.sendTransaction(
      transaction,
      [this.issuerKeypair]
    );

    await this.connection.confirmTransaction(signature, 'confirmed');

    return {
      success: true,
      transactionSignature: signature,
      updatedFields: Object.keys(updates)
    };
  }

  private calculateExpiry(level: VerificationLevel): number {
    const expiryYears = {
      BASIC: 1,
      ENHANCED: 3,
      INSTITUTIONAL: 5
    };

    return Date.now() + (expiryYears[level] * 365 * 24 * 60 * 60 * 1000);
  }

  private async verifySignature(
    data: any,
    signature: string,
    issuerPubkey: PublicKey
  ): Promise<boolean> {
    // Implement Ed25519 signature verification
    // ...
  }
}
```

**Step 3: Integrate with KYC Service**
```typescript
// lib/services/kyc/kyc.service.ts
import { SASClient } from '@/lib/solana/sas-client';

export class KYCService {
  private sasClient: SASClient;

  async handleVerificationSuccess(
    verificationId: string,
    result: StripeVerificationResult
  ): Promise<void> {
    // ... existing code

    // Create on-chain attestation
    const attestationResult = await this.sasClient.createAttestation(
      user.walletAddress!,
      {
        level: verification.verificationLevel,
        jurisdiction: result.jurisdiction,
        amlCompliant: verification.amlScreeningPassed,
        riskScore: verification.riskScore,
        biometricVerified: result.biometricVerified
      }
    );

    // Store attestation metadata in database
    await this.attestationRepository.create({
      userId: user.id,
      verificationId: verificationId,
      attestationId: attestationResult.attestationId,
      attestationHash: attestationResult.attestationHash,
      transactionSignature: attestationResult.transactionSignature,
      schemaId: KYC_SCHEMA_ID,
      attestationData: result,
      verificationLevel: verification.verificationLevel,
      jurisdiction: result.jurisdiction,
      amlCompliant: verification.amlScreeningPassed,
      riskScore: verification.riskScore,
      biometricVerified: result.biometricVerified,
      issuedAt: new Date(),
      expiresAt: new Date(attestationResult.expiryTimestamp),
      isActive: true
    });

    // Log to audit trail
    await this.auditService.log({
      userId: user.id,
      action: AuditAction.ATTESTATION_CREATED,
      resourceType: 'attestation',
      resourceId: attestationResult.attestationId,
      metadata: {
        transactionSignature: attestationResult.transactionSignature,
        verificationLevel: verification.verificationLevel
      }
    });
  }
}
```

**Environment Variables:**
```bash
# Solana Configuration
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_NETWORK=devnet
SOLANA_SAS_PROGRAM_ID=...
SOLANA_ISSUER_PRIVATE_KEY=[...]  # Keypair as JSON array
SOLANA_COMMITMENT_LEVEL=confirmed
```

**Dependencies:**
```json
{
  "@identity.com/sol-did-client": "^0.5.0",
  "@solana/web3.js": "^1.98.4",
  "@solana/spl-token": "^0.4.14"
}
```

**Testing Strategy:**
1. **Local testing**: Use Solana Test Validator
2. **Devnet testing**: Deploy to devnet first
3. **Mainnet**: Only after thorough testing

**Estimated Effort:** 7-10 days

---

### 4.2 Transaction Signing Flow

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Location:** `components/blockchain/TransactionSigner.tsx`

**Description:**
User-friendly interface for signing blockchain transactions with Privy wallets.

**Implementation:**
```typescript
// For embedded wallets (Privy)
import { usePrivy } from '@privy-io/react-auth';

export function TransactionSigner() {
  const { signTransaction } = usePrivy();

  const handleSign = async (transaction: Transaction) => {
    const signed = await signTransaction(transaction);
    // Submit to blockchain
  };
}

// For external wallets (Phantom, Solflare)
import { useWallet } from '@solana/wallet-adapter-react';

export function ExternalWalletSigner() {
  const { signTransaction, sendTransaction } = useWallet();

  const handleSign = async (transaction: Transaction) => {
    const signed = await signTransaction(transaction);
    const signature = await sendTransaction(signed, connection);
    await connection.confirmTransaction(signature);
  };
}
```

**Estimated Effort:** 3-4 days

---

### 4.3 Gas Fee Estimation

**Status:** ❌ Not Implemented
**Priority:** MEDIUM
**Location:** `lib/solana/fee-estimator.ts`

**Description:**
Estimate transaction costs before execution.

**Implementation:**
```typescript
export class FeeEstimator {
  async estimateAttestationCost(): Promise<FeeEstimate> {
    const recentBlockhash = await this.connection.getRecentBlockhash();
    const transaction = new Transaction({ recentBlockhash: recentBlockhash.blockhash });

    // Add placeholder instruction
    transaction.add(/* attestation instruction */);

    const fee = await transaction.getEstimatedFee(this.connection);

    return {
      lamports: fee,
      sol: fee / LAMPORTS_PER_SOL,
      usd: await this.convertToUSD(fee)
    };
  }

  private async convertToUSD(lamports: number): Promise<number> {
    // Fetch SOL price from CoinGecko or similar
    const solPrice = await this.getSolPrice();
    return (lamports / LAMPORTS_PER_SOL) * solPrice;
  }
}
```

**Estimated Effort:** 2-3 days

---

### 4.4 Transaction Retry Logic

**Status:** ❌ Not Implemented
**Priority:** MEDIUM
**Location:** `lib/solana/transaction-manager.ts`

**Description:**
Robust retry mechanism for failed transactions due to network congestion.

**Implementation:**
```typescript
export class TransactionManager {
  async sendWithRetry(
    transaction: Transaction,
    maxRetries: number = 3
  ): Promise<string> {
    let attempts = 0;
    let lastError: Error;

    while (attempts < maxRetries) {
      try {
        const signature = await this.connection.sendRawTransaction(
          transaction.serialize(),
          { skipPreflight: false, maxRetries: 0 }
        );

        await this.confirmTransaction(signature);
        return signature;
      } catch (error) {
        lastError = error as Error;
        attempts++;

        if (attempts < maxRetries) {
          // Exponential backoff
          await this.sleep(Math.pow(2, attempts) * 1000);

          // Get fresh blockhash
          const { blockhash } = await this.connection.getRecentBlockhash();
          transaction.recentBlockhash = blockhash;
        }
      }
    }

    throw new Error(`Transaction failed after ${maxRetries} attempts: ${lastError.message}`);
  }

  private async confirmTransaction(signature: string): Promise<void> {
    const confirmation = await this.connection.confirmTransaction(
      signature,
      'confirmed'
    );

    if (confirmation.value.err) {
      throw new Error(`Transaction failed: ${confirmation.value.err}`);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

**Estimated Effort:** 2-3 days

---

### 4.5 Block Confirmation Monitoring

**Status:** ❌ Not Implemented
**Priority:** MEDIUM
**Location:** `lib/solana/confirmation-monitor.ts`

**Description:**
Monitor transaction confirmations and update UI in real-time.

**Implementation:**
```typescript
export class ConfirmationMonitor {
  async monitorTransaction(
    signature: string,
    onUpdate: (status: ConfirmationStatus) => void
  ): Promise<void> {
    let confirmedBlockHeight = await this.connection.getBlockHeight();

    const subscription = this.connection.onSignature(
      signature,
      (result, context) => {
        if (result.err) {
          onUpdate({
            status: 'failed',
            confirmations: 0,
            error: result.err
          });
        } else {
          onUpdate({
            status: 'confirmed',
            confirmations: context.slot - confirmedBlockHeight,
            blockTime: result.blockTime
          });
        }
      },
      'confirmed'
    );

    // Timeout after 60 seconds
    setTimeout(() => {
      this.connection.removeSignatureListener(subscription);
      onUpdate({ status: 'timeout', confirmations: 0 });
    }, 60000);
  }
}
```

**UI Integration:**
```typescript
const [txStatus, setTxStatus] = useState<'pending' | 'confirming' | 'confirmed' | 'failed'>('pending');

await monitor.monitorTransaction(signature, (status) => {
  if (status.status === 'confirmed') {
    setTxStatus('confirmed');
    toast.success('Attestation created successfully!');
  } else if (status.status === 'failed') {
    setTxStatus('failed');
    toast.error('Transaction failed');
  }
});
```

**Estimated Effort:** 2-3 days

---

### 4.6 Devnet ↔ Mainnet Switching

**Status:** ⚠️ Partial (connection configured)
**Priority:** MEDIUM
**Location:** `lib/solana/network-switcher.ts`

**Description:**
Easy switching between Solana networks for testing vs production.

**Implementation:**
```typescript
// lib/solana/network-switcher.ts
export enum SolanaNetwork {
  MAINNET = 'mainnet-beta',
  DEVNET = 'devnet',
  TESTNET = 'testnet',
  LOCALNET = 'localnet'
}

export class NetworkSwitcher {
  private static instances: Map<SolanaNetwork, Connection> = new Map();

  static getConnection(network?: SolanaNetwork): Connection {
    const targetNetwork = network || this.getCurrentNetwork();

    if (!this.instances.has(targetNetwork)) {
      const endpoint = this.getEndpoint(targetNetwork);
      this.instances.set(
        targetNetwork,
        new Connection(endpoint, 'confirmed')
      );
    }

    return this.instances.get(targetNetwork)!;
  }

  private static getEndpoint(network: SolanaNetwork): string {
    const endpoints = {
      [SolanaNetwork.MAINNET]: process.env.SOLANA_MAINNET_RPC_URL || 'https://api.mainnet-beta.solana.com',
      [SolanaNetwork.DEVNET]: process.env.SOLANA_DEVNET_RPC_URL || 'https://api.devnet.solana.com',
      [SolanaNetwork.TESTNET]: 'https://api.testnet.solana.com',
      [SolanaNetwork.LOCALNET]: 'http://localhost:8899'
    };

    return endpoints[network];
  }

  private static getCurrentNetwork(): SolanaNetwork {
    const env = process.env.SOLANA_NETWORK || 'devnet';
    return env as SolanaNetwork;
  }

  static isMainnet(): boolean {
    return this.getCurrentNetwork() === SolanaNetwork.MAINNET;
  }
}
```

**Environment-based Configuration:**
```bash
# .env.development
SOLANA_NETWORK=devnet
SOLANA_DEVNET_RPC_URL=https://api.devnet.solana.com

# .env.production
SOLANA_NETWORK=mainnet-beta
SOLANA_MAINNET_RPC_URL=https://solana-api.projectserum.com
```

**Safety Checks:**
```typescript
// Prevent accidental mainnet operations in development
if (NetworkSwitcher.isMainnet() && process.env.NODE_ENV === 'development') {
  throw new Error('Cannot use mainnet in development environment');
}
```

**Estimated Effort:** 1-2 days

---

## 5. Third-Party Integration SDK

### 5.1 JavaScript SDK

**Status:** ❌ Not Implemented
**Priority:** HIGH (Required for B2B2C)
**Location:** `packages/verifyonce-sdk/`

**Description:**
Official JavaScript/TypeScript SDK for integrating VerifyOnce into third-party applications.

**Package Structure:**
```
packages/verifyonce-sdk/
├── src/
│   ├── index.ts               # Main entry point
│   ├── client.ts              # VerifyOnce API client
│   ├── types.ts               # TypeScript types
│   ├── errors.ts              # Custom error classes
│   └── utils.ts               # Helper functions
├── package.json
├── tsconfig.json
├── README.md
└── examples/
    ├── node-example.js
    ├── browser-example.html
    └── react-example.tsx
```

**Implementation:**
```typescript
// packages/verifyonce-sdk/src/index.ts
export class VerifyOnce {
  private apiKey: string;
  private baseUrl: string;

  constructor(config: VerifyOnceConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://api.verifyonce.com';
  }

  /**
   * Verify a user's attestation
   */
  async verifyUser(identifier: string): Promise<AttestationData> {
    const response = await fetch(`${this.baseUrl}/v1/verify`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ identifier })
    });

    if (!response.ok) {
      throw new VerifyOnceError(
        `Verification failed: ${response.statusText}`,
        response.status
      );
    }

    return response.json();
  }

  /**
   * Check if user meets minimum KYC level
   */
  async checkKYCLevel(
    identifier: string,
    minimumLevel: VerificationLevel
  ): Promise<boolean> {
    const attestation = await this.verifyUser(identifier);

    const levels: Record<VerificationLevel, number> = {
      BASIC: 1,
      ENHANCED: 2,
      INSTITUTIONAL: 3
    };

    return levels[attestation.kycLevel] >= levels[minimumLevel];
  }

  /**
   * Verify age without revealing birth date
   */
  async verifyAge(identifier: string, minimumAge: number): Promise<boolean> {
    const response = await fetch(`${this.baseUrl}/v1/verify/age`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ identifier, minimumAge })
    });

    const result = await response.json();
    return result.verified;
  }

  /**
   * Create a verification session (redirect user to VerifyOnce)
   */
  async createVerificationSession(
    options: CreateSessionOptions
  ): Promise<VerificationSession> {
    const response = await fetch(`${this.baseUrl}/v1/sessions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(options)
    });

    return response.json();
  }

  /**
   * Subscribe to webhooks
   */
  async subscribeToWebhook(
    event: WebhookEvent,
    url: string
  ): Promise<Webhook> {
    const response = await fetch(`${this.baseUrl}/v1/webhooks`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ event, url })
    });

    return response.json();
  }
}

// Usage example
import { VerifyOnce } from '@verifyonce/sdk';

const client = new VerifyOnce({ apiKey: 'pk_live_...' });

// Check if user is verified
const attestation = await client.verifyUser('user@example.com');

if (attestation.kycLevel === 'ENHANCED') {
  // Grant access to premium features
}

// Age gate
const isOver21 = await client.verifyAge('user@example.com', 21);

if (isOver21) {
  // Allow purchase of age-restricted products
}
```

**Package Publishing:**
```bash
npm publish @verifyonce/sdk
```

**Documentation:**
- TypeDoc for API reference
- Getting started guide
- Code examples for common use cases

**Estimated Effort:** 5-7 days

---

### 5.2 Verification Widget (Embeddable)

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Location:** `packages/verifyonce-widget/`

**Description:**
Embeddable JavaScript widget for drop-in verification on any website.

**Usage:**
```html
<!-- Drop this in any website -->
<script src="https://cdn.verifyonce.com/widget.js"></script>
<div id="verifyonce-widget"
     data-api-key="pk_live_..."
     data-level="ENHANCED"
     data-theme="auto"
     data-on-success="handleVerification">
</div>

<script>
function handleVerification(attestation) {
  console.log('User verified:', attestation);
  // Proceed with your app logic
}
</script>
```

**Widget Features:**
- Responsive design (mobile + desktop)
- Customizable theme (light, dark, auto)
- Multiple embed modes: modal, inline, popup
- Real-time status updates
- Success/error callbacks
- Localization support

**Implementation:**
```typescript
// packages/verifyonce-widget/src/widget.ts
class VerifyOnceWidget {
  private container: HTMLElement;
  private config: WidgetConfig;
  private iframe: HTMLIFrameElement;

  constructor(elementId: string, config: WidgetConfig) {
    this.container = document.getElementById(elementId)!;
    this.config = config;
    this.render();
  }

  private render() {
    // Create iframe to isolate widget styles
    this.iframe = document.createElement('iframe');
    this.iframe.src = `${this.config.baseUrl}/embed?` + new URLSearchParams({
      apiKey: this.config.apiKey,
      level: this.config.level,
      theme: this.config.theme || 'auto'
    });
    this.iframe.style.width = '100%';
    this.iframe.style.height = '600px';
    this.iframe.style.border = 'none';

    this.container.appendChild(this.iframe);

    // Listen for messages from iframe
    window.addEventListener('message', (event) => {
      if (event.origin !== this.config.baseUrl) return;

      if (event.data.type === 'VERIFICATION_SUCCESS') {
        this.config.onSuccess?.(event.data.attestation);
      } else if (event.data.type === 'VERIFICATION_ERROR') {
        this.config.onError?.(event.data.error);
      }
    });
  }

  destroy() {
    this.iframe.remove();
  }
}

// Auto-initialize widgets on page load
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[id^="verifyonce-widget"]').forEach((el) => {
    const config = {
      apiKey: el.getAttribute('data-api-key')!,
      level: el.getAttribute('data-level') as VerificationLevel,
      theme: el.getAttribute('data-theme'),
      onSuccess: window[el.getAttribute('data-on-success')!],
      onError: window[el.getAttribute('data-on-error')!]
    };

    new VerifyOnceWidget(el.id, config);
  });
});
```

**CDN Hosting:**
- Host on Cloudflare CDN for global delivery
- Versioned releases: `widget@1.0.0.js`
- Minified production builds

**Estimated Effort:** 7-10 days

---

### 5.3 Webhook System for Partners

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Location:** `app/api/webhooks/outgoing/`

**Description:**
Allow partners to subscribe to verification events via webhooks.

**Webhook Events:**
```typescript
enum WebhookEvent {
  VERIFICATION_STARTED = 'verification.started',
  VERIFICATION_COMPLETED = 'verification.completed',
  VERIFICATION_FAILED = 'verification.failed',
  ATTESTATION_CREATED = 'attestation.created',
  ATTESTATION_REVOKED = 'attestation.revoked',
  ATTESTATION_EXPIRED = 'attestation.expired',
  USER_CREATED = 'user.created'
}
```

**Webhook Payload:**
```json
{
  "id": "evt_xyz123",
  "type": "verification.completed",
  "created_at": "2025-10-24T12:00:00Z",
  "data": {
    "verification_id": "ver_abc456",
    "user_id": "user_def789",
    "level": "ENHANCED",
    "status": "APPROVED",
    "attestation_id": "att_ghi012"
  }
}
```

**Implementation:**
```typescript
// lib/services/webhook.service.ts
import crypto from 'crypto';

export class WebhookService {
  async sendWebhook(
    partnerId: string,
    event: WebhookEvent,
    data: any
  ): Promise<void> {
    // Get partner's webhook URL from database
    const webhook = await this.webhookRepository.findByPartner(partnerId, event);

    if (!webhook || !webhook.isActive) return;

    const payload = {
      id: `evt_${cuid()}`,
      type: event,
      created_at: new Date().toISOString(),
      data
    };

    // Generate HMAC signature for verification
    const signature = this.generateSignature(payload, webhook.secret);

    // Send webhook with retries
    await this.sendWithRetry(webhook.url, payload, signature);

    // Log webhook delivery
    await this.webhookLogRepository.create({
      webhookId: webhook.id,
      event,
      payload,
      status: 'success',
      sentAt: new Date()
    });
  }

  private async sendWithRetry(
    url: string,
    payload: any,
    signature: string,
    maxRetries: number = 3
  ): Promise<void> {
    let attempts = 0;

    while (attempts < maxRetries) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-VerifyOnce-Signature': signature,
            'X-VerifyOnce-Event': payload.type,
            'User-Agent': 'VerifyOnce-Webhooks/1.0'
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(5000) // 5 second timeout
        });

        if (response.ok) {
          return; // Success
        }

        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      } catch (error) {
        attempts++;

        if (attempts < maxRetries) {
          // Exponential backoff: 1s, 2s, 4s
          await this.sleep(Math.pow(2, attempts) * 1000);
        } else {
          // Log failed delivery for manual review
          await this.webhookLogRepository.create({
            webhookId: webhook.id,
            event: payload.type,
            payload,
            status: 'failed',
            error: (error as Error).message,
            sentAt: new Date()
          });
        }
      }
    }
  }

  private generateSignature(payload: any, secret: string): string {
    return crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');
  }

  static verifySignature(
    payload: string,
    signature: string,
    secret: string
  ): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

**Database Schema:**
```prisma
model Webhook {
  id          String    @id @default(cuid())
  partnerId   String    @map("partner_id")
  event       WebhookEvent
  url         String
  secret      String    // For HMAC signature
  isActive    Boolean   @default(true)
  createdAt   DateTime  @default(now())

  partner     Partner   @relation(fields: [partnerId], references: [id])
  logs        WebhookLog[]

  @@map("webhooks")
}

model WebhookLog {
  id          String    @id @default(cuid())
  webhookId   String
  event       WebhookEvent
  payload     Json
  status      String    // 'success', 'failed', 'retrying'
  error       String?
  sentAt      DateTime

  webhook     Webhook   @relation(fields: [webhookId], references: [id])

  @@map("webhook_logs")
}
```

**Partner API Endpoints:**
```typescript
POST   /api/partners/webhooks              // Create webhook subscription
GET    /api/partners/webhooks              // List subscriptions
DELETE /api/partners/webhooks/:id          // Delete subscription
GET    /api/partners/webhooks/logs         // View delivery logs
POST   /api/partners/webhooks/:id/test     // Send test webhook
```

**Estimated Effort:** 5-7 days

---

### 5.4 API Authentication for Partners (API Keys)

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Location:** `lib/middleware/api-key-auth.ts`

**Description:**
Secure API key authentication system for partner integrations.

**API Key Format:**
```
pk_live_abc123def456...     # Production key
pk_test_xyz789uvw012...     # Test/sandbox key
```

**Database Schema:**
```prisma
model Partner {
  id              String    @id @default(cuid())
  name            String
  email           String
  website         String?
  status          PartnerStatus @default(PENDING)

  apiKeys         APIKey[]
  webhooks        Webhook[]
  usageMetrics    PartnerUsage[]

  createdAt       DateTime  @default(now())

  @@map("partners")
}

model APIKey {
  id              String    @id @default(cuid())
  partnerId       String
  name            String    // e.g., "Production", "Development"
  keyPrefix       String    @unique  // "pk_live_abc123"
  keyHash         String    // SHA-256 hash of full key
  environment     Environment // LIVE, TEST

  // Permissions
  scopes          String[]  // ['verify:read', 'attestations:write']

  // Rate limiting
  rateLimit       Int       @default(100)  // requests per minute

  // Usage tracking
  lastUsedAt      DateTime?
  totalRequests   Int       @default(0)

  isActive        Boolean   @default(true)
  expiresAt       DateTime?
  createdAt       DateTime  @default(now())

  partner         Partner   @relation(fields: [partnerId], references: [id])

  @@map("api_keys")
}

enum Environment {
  LIVE
  TEST
}

enum PartnerStatus {
  PENDING
  ACTIVE
  SUSPENDED
  CANCELLED
}
```

**API Key Generation:**
```typescript
// lib/services/api-key.service.ts
import crypto from 'crypto';

export class APIKeyService {
  async generateAPIKey(
    partnerId: string,
    environment: Environment,
    name: string
  ): Promise<{ key: string; keyId: string }> {
    // Generate secure random key
    const randomBytes = crypto.randomBytes(32);
    const key = randomBytes.toString('hex');

    // Create prefix
    const prefix = environment === Environment.LIVE ? 'pk_live' : 'pk_test';
    const fullKey = `${prefix}_${key}`;

    // Hash for storage (never store plaintext)
    const keyHash = crypto
      .createHash('sha256')
      .update(fullKey)
      .digest('hex');

    // Store in database
    const apiKey = await this.apiKeyRepository.create({
      partnerId,
      name,
      keyPrefix: `${prefix}_${key.substring(0, 8)}`,
      keyHash,
      environment,
      scopes: ['verify:read'], // Default scopes
      rateLimit: 100,
      isActive: true
    });

    // Return full key (only time it's shown to partner)
    return {
      key: fullKey,
      keyId: apiKey.id
    };
  }

  async validateAPIKey(providedKey: string): Promise<APIKey | null> {
    // Hash provided key
    const keyHash = crypto
      .createHash('sha256')
      .update(providedKey)
      .digest('hex');

    // Look up in database
    const apiKey = await this.apiKeyRepository.findByHash(keyHash);

    if (!apiKey || !apiKey.isActive) {
      return null;
    }

    // Check expiration
    if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
      return null;
    }

    // Update usage stats
    await this.apiKeyRepository.update(apiKey.id, {
      lastUsedAt: new Date(),
      totalRequests: apiKey.totalRequests + 1
    });

    return apiKey;
  }

  async checkScopes(apiKey: APIKey, requiredScope: string): Promise<boolean> {
    return apiKey.scopes.includes(requiredScope) || apiKey.scopes.includes('*');
  }
}
```

**Authentication Middleware:**
```typescript
// lib/middleware/api-key-auth.ts
import { NextRequest, NextResponse } from 'next/server';
import { APIKeyService } from '@/lib/services/api-key.service';

export function withAPIKeyAuth(
  handler: (req: NextRequest, apiKey: APIKey) => Promise<Response>,
  requiredScope?: string
) {
  return async (req: NextRequest): Promise<Response> => {
    // Extract API key from Authorization header
    const authHeader = req.headers.get('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid Authorization header' },
        { status: 401 }
      );
    }

    const apiKeyValue = authHeader.substring(7); // Remove "Bearer "

    // Validate API key
    const apiKeyService = new APIKeyService();
    const apiKey = await apiKeyService.validateAPIKey(apiKeyValue);

    if (!apiKey) {
      return NextResponse.json(
        { error: 'Invalid API key' },
        { status: 401 }
      );
    }

    // Check scopes if required
    if (requiredScope) {
      const hasScope = await apiKeyService.checkScopes(apiKey, requiredScope);

      if (!hasScope) {
        return NextResponse.json(
          { error: `Missing required scope: ${requiredScope}` },
          { status: 403 }
        );
      }
    }

    // Check rate limit
    const rateLimitOk = await checkRateLimit(apiKey);

    if (!rateLimitOk) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429 },
        {
          headers: {
            'X-RateLimit-Limit': apiKey.rateLimit.toString(),
            'X-RateLimit-Reset': getResetTime().toString()
          }
        }
      );
    }

    // Execute handler with authenticated API key
    return handler(req, apiKey);
  };
}
```

**Usage in API Routes:**
```typescript
// app/api/partners/verify/route.ts
import { withAPIKeyAuth } from '@/lib/middleware/api-key-auth';

export const POST = withAPIKeyAuth(
  async (req, apiKey) => {
    const { identifier } = await req.json();

    // Verify user
    const attestation = await verifyUser(identifier, apiKey.partnerId);

    return NextResponse.json(attestation);
  },
  'verify:read' // Required scope
);
```

**Estimated Effort:** 5-7 days

---

### 5.5 Rate Limiting for API

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Location:** `lib/middleware/rate-limit.ts`

**Description:**
Implement rate limiting to prevent API abuse and ensure fair usage.

**Implementation:**
```typescript
// lib/middleware/rate-limit.ts
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!
});

export async function checkRateLimit(
  apiKey: APIKey
): Promise<boolean> {
  const key = `ratelimit:${apiKey.id}:${getCurrentMinute()}`;

  const current = await redis.incr(key);

  if (current === 1) {
    // First request in this minute, set expiry
    await redis.expire(key, 60);
  }

  return current <= apiKey.rateLimit;
}

function getCurrentMinute(): string {
  return Math.floor(Date.now() / 60000).toString();
}
```

**Rate Limit Tiers:**
```typescript
const RATE_LIMITS = {
  FREE: 100,      // 100 requests/minute
  STARTUP: 1000,  // 1000 requests/minute
  GROWTH: 5000,   // 5000 requests/minute
  ENTERPRISE: -1  // Unlimited
};
```

**Dependencies:**
```json
{
  "@upstash/redis": "^1.34.3"
}
```

**Environment Variables:**
```bash
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...
```

**Estimated Effort:** 2-3 days

---

## 6. Compliance & Admin Tools

### 6.1 Admin Dashboard (Summary)

**Status:** ❌ Not Implemented
**Priority:** HIGH
**Location:** `/app/admin/*`

Already detailed in section 1.5 above. See that section for complete requirements.

**Estimated Effort:** 10-14 days

---

### 6.2 Real-Time AML/Sanctions Screening Integration

**Status:** ❌ Not Implemented
**Priority:** HIGH (Institutional tier requirement)
**Location:** `lib/services/aml/`

**Description:**
Integrate third-party AML screening providers for institutional-grade compliance.

**Provider Options:**

**1. Chainalysis (Recommended for crypto)**
- On-chain transaction monitoring
- Sanctions screening
- Wallet risk scoring
- Pricing: ~$0.10-$0.50 per check

**2. ComplyAdvantage**
- Global sanctions lists (OFAC, UN, EU, UK)
- PEP database
- Adverse media screening
- Pricing: ~$0.25-$1.00 per check

**3. Elliptic**
- Crypto-focused AML
- Wallet screening
- Transaction monitoring
- Pricing: Custom enterprise

**Implementation:**
```typescript
// lib/services/aml/provider.interface.ts
export interface AMLProvider {
  screenUser(userData: PersonalData): Promise<AMLResult>;
  screenWallet(walletAddress: string): Promise<WalletRiskResult>;
  checkSanctions(name: string, dob: Date, nationality: string): Promise<SanctionsResult>;
  checkPEP(name: string, dob: Date): Promise<PEPResult>;
  monitorWallet(walletAddress: string): Promise<MonitoringResult>;
}

export interface AMLResult {
  passed: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskScore: number; // 0-100
  findings: AMLFinding[];
  recommendations: string[];
}

export interface AMLFinding {
  type: 'SANCTIONS_HIT' | 'PEP_MATCH' | 'ADVERSE_MEDIA' | 'HIGH_RISK_JURISDICTION';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  source: string;
  confidence: number; // 0-100
}
```

**Chainalysis Integration Example:**
```typescript
// lib/services/aml/chainalysis.provider.ts
import { Chainalysis } from '@chainalysis/sdk';

export class ChainalysisProvider implements AMLProvider {
  private client: Chainalysis;

  constructor() {
    this.client = new Chainalysis({
      apiKey: process.env.CHAINALYSIS_API_KEY!
    });
  }

  async screenWallet(walletAddress: string): Promise<WalletRiskResult> {
    const result = await this.client.screenAddress(walletAddress);

    return {
      address: walletAddress,
      riskLevel: this.mapRiskLevel(result.risk),
      riskScore: result.riskScore,
      cluster: result.cluster,
      category: result.category, // 'exchange', 'mixer', 'gambling', 'sanctions'
      directExposure: result.directExposure,
      indirectExposure: result.indirectExposure,
      findings: result.alerts.map(alert => ({
        type: alert.alertType,
        severity: alert.severity,
        description: alert.description,
        source: 'Chainalysis',
        confidence: alert.confidence
      }))
    };
  }

  async checkSanctions(
    name: string,
    dob: Date,
    nationality: string
  ): Promise<SanctionsResult> {
    const result = await this.client.sanctionsScreening({
      name,
      dateOfBirth: dob.toISOString(),
      nationality
    });

    return {
      match: result.match,
      confidence: result.confidence,
      lists: result.matchedLists, // ['OFAC SDN', 'UN Consolidated']
      details: result.matchDetails
    };
  }

  async monitorWallet(walletAddress: string): Promise<MonitoringResult> {
    // Subscribe to ongoing monitoring
    const subscription = await this.client.monitorAddress(walletAddress, {
      alertOnHighRisk: true,
      alertOnSanctions: true,
      frequency: 'realtime'
    });

    return {
      subscriptionId: subscription.id,
      status: 'active',
      monitoredSince: new Date()
    };
  }

  private mapRiskLevel(chainalysisRisk: string): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    const mapping: Record<string, 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'> = {
      'low': 'LOW',
      'medium': 'MEDIUM',
      'high': 'HIGH',
      'severe': 'CRITICAL'
    };
    return mapping[chainalysisRisk.toLowerCase()] || 'MEDIUM';
  }
}
```

**AML Service Orchestration:**
```typescript
// lib/services/aml/aml.service.ts
export class AMLService {
  private provider: AMLProvider;

  constructor() {
    // Select provider based on configuration
    const providerType = process.env.AML_PROVIDER || 'chainalysis';

    switch (providerType) {
      case 'chainalysis':
        this.provider = new ChainalysisProvider();
        break;
      case 'complyadvantage':
        this.provider = new ComplyAdvantageProvider();
        break;
      default:
        throw new Error(`Unknown AML provider: ${providerType}`);
    }
  }

  async screenUser(
    userId: string,
    verificationId: string
  ): Promise<AMLScreeningResult> {
    // Get user personal data
    const personalData = await this.personalDataRepository.findByUserId(userId);
    const user = await this.userRepository.findById(userId);

    // Run sanctions screening
    const sanctionsResult = await this.provider.checkSanctions(
      personalData.fullName,
      personalData.dateOfBirth,
      personalData.nationality
    );

    // Run PEP screening
    const pepResult = await this.provider.checkPEP(
      personalData.fullName,
      personalData.dateOfBirth
    );

    // Screen wallet if user has one
    let walletResult;
    if (user.walletAddress) {
      walletResult = await this.provider.screenWallet(user.walletAddress);
    }

    // Calculate overall risk
    const overallRisk = this.calculateOverallRisk(
      sanctionsResult,
      pepResult,
      walletResult
    );

    // Update verification record
    await this.verificationRepository.update(verificationId, {
      amlScreeningPassed: overallRisk.passed,
      sanctionsCheckPassed: !sanctionsResult.match,
      pepCheckPassed: !pepResult.match,
      riskLevel: overallRisk.riskLevel,
      riskScore: overallRisk.riskScore
    });

    // Log to audit trail
    await this.auditService.log({
      userId,
      action: AuditAction.AML_SCREENING,
      resourceType: 'verification',
      resourceId: verificationId,
      metadata: {
        riskScore: overallRisk.riskScore,
        findings: overallRisk.findings
      }
    });

    return overallRisk;
  }

  private calculateOverallRisk(
    sanctionsResult: SanctionsResult,
    pepResult: PEPResult,
    walletResult?: WalletRiskResult
  ): AMLScreeningResult {
    const findings: AMLFinding[] = [];
    let riskScore = 0;

    // Sanctions hit = critical
    if (sanctionsResult.match) {
      findings.push({
        type: 'SANCTIONS_HIT',
        severity: 'CRITICAL',
        description: `Matched sanctions list: ${sanctionsResult.lists.join(', ')}`,
        source: 'Sanctions Database',
        confidence: sanctionsResult.confidence
      });
      riskScore += 100; // Automatic fail
    }

    // PEP match = high risk
    if (pepResult.match) {
      findings.push({
        type: 'PEP_MATCH',
        severity: 'HIGH',
        description: `Politically Exposed Person: ${pepResult.details}`,
        source: 'PEP Database',
        confidence: pepResult.confidence
      });
      riskScore += 50;
    }

    // Wallet risk
    if (walletResult && walletResult.riskScore > 70) {
      findings.push({
        type: 'HIGH_RISK_WALLET',
        severity: 'HIGH',
        description: `Wallet associated with ${walletResult.category}`,
        source: 'Chainalysis',
        confidence: 90
      });
      riskScore += walletResult.riskScore * 0.5;
    }

    // Determine risk level
    let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    if (riskScore >= 90) riskLevel = 'CRITICAL';
    else if (riskScore >= 60) riskLevel = 'HIGH';
    else if (riskScore >= 30) riskLevel = 'MEDIUM';
    else riskLevel = 'LOW';

    return {
      passed: riskScore < 60, // Fail if >= 60
      riskLevel,
      riskScore: Math.min(riskScore, 100),
      findings,
      recommendations: this.generateRecommendations(findings)
    };
  }

  private generateRecommendations(findings: AMLFinding[]): string[] {
    const recommendations: string[] = [];

    if (findings.some(f => f.type === 'SANCTIONS_HIT')) {
      recommendations.push('DO NOT APPROVE: Sanctions hit detected. Escalate to compliance team immediately.');
    }

    if (findings.some(f => f.type === 'PEP_MATCH')) {
      recommendations.push('Enhanced due diligence required. Request source of funds documentation.');
    }

    if (findings.some(f => f.type === 'HIGH_RISK_WALLET')) {
      recommendations.push('Wallet screening flagged high risk. Consider ongoing monitoring.');
    }

    if (findings.length === 0) {
      recommendations.push('No adverse findings. Proceed with approval.');
    }

    return recommendations;
  }
}
```

**Database Updates:**
```prisma
// Add to Verification model
model Verification {
  // ... existing fields

  // AML/Compliance results (already exist in schema)
  amlScreeningPassed    Boolean @default(false)
  sanctionsCheckPassed  Boolean @default(false)
  pepCheckPassed        Boolean @default(false)
  riskLevel             RiskLevel
  riskScore             Int      // 0-100

  // AML provider info
  amlProvider           String?  // 'chainalysis', 'complyadvantage'
  amlProviderReference  String?  // Provider's internal ID
  amlScreenedAt         DateTime?
}
```

**Environment Variables:**
```bash
# AML Provider Configuration
AML_PROVIDER=chainalysis
CHAINALYSIS_API_KEY=...
CHAINALYSIS_API_URL=https://api.chainalysis.com

# Alternative: ComplyAdvantage
# AML_PROVIDER=complyadvantage
# COMPLYADVANTAGE_API_KEY=...
```

**Cost Impact on Institutional Tier:**
```typescript
// Pricing calculation
const institutionalVerificationCost = {
  stripe: 1.50,
  chainalysis: 0.50,
  complyadvantage: 0.25 (if also used),
  total: 2.25
};

const institutionalPrice = 50.00;
const margin = 50.00 - 2.25 = 47.75;
const marginPercent = (47.75 / 50.00) * 100 = 95.5%;
// Still excellent margins!
```

**Estimated Effort:** 7-10 days

---

### 6.3 GDPR Data Export Automation

**Status:** ⚠️ Backend repository ready, export logic missing
**Priority:** MEDIUM (Legal requirement)
**Location:** `lib/services/gdpr/data-export.service.ts`

**Description:**
Automated data export in response to GDPR Article 15 (Right of Access) requests.

**Implementation:**
```typescript
// lib/services/gdpr/data-export.service.ts
export class DataExportService {
  async generateUserDataExport(userId: string): Promise<DataExport> {
    // Gather all user data from multiple tables
    const userData = await this.gatherUserData(userId);

    // Generate export in multiple formats
    const json = this.generateJSON(userData);
    const csv = this.generateCSV(userData);
    const pdf = await this.generatePDF(userData);

    // Upload to temporary secure storage (S3 with pre-signed URL)
    const downloadUrl = await this.uploadExport(json, userId);

    // Create data subject request record
    const request = await this.dataSubjectRequestRepository.create({
      userId,
      requestType: DataSubjectRequestType.ACCESS,
      status: RequestStatus.COMPLETED,
      responseSentAt: new Date(),
      responseMethod: 'download_link',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      completedAt: new Date()
    });

    // Send email with download link
    await this.emailService.sendDataExportEmail(userId, downloadUrl);

    // Log to audit trail
    await this.auditService.log({
      userId,
      action: AuditAction.DATA_EXPORTED,
      resourceType: 'data_export',
      resourceId: request.id,
      metadata: { formats: ['json', 'csv', 'pdf'] }
    });

    return {
      requestId: request.id,
      downloadUrl,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      formats: ['json', 'csv', 'pdf']
    };
  }

  private async gatherUserData(userId: string): Promise<UserDataExport> {
    const [
      user,
      personalData,
      verifications,
      attestations,
      documents,
      consents,
      auditLogs,
      biometricData
    ] = await Promise.all([
      this.userRepository.findById(userId),
      this.personalDataRepository.findByUserId(userId),
      this.verificationRepository.findByUserId(userId),
      this.attestationRepository.findByUserId(userId),
      this.documentRepository.findByUserId(userId),
      this.consentRepository.findByUserId(userId),
      this.auditLogRepository.findByUserId(userId),
      this.biometricDataRepository.findByUserId(userId)
    ]);

    return {
      user: this.sanitizeUser(user),
      personalData: this.decryptPersonalData(personalData),
      verifications,
      attestations,
      documents: documents.map(d => this.sanitizeDocument(d)),
      consents,
      auditLogs,
      biometricData
    };
  }

  private generateJSON(userData: UserDataExport): string {
    return JSON.stringify(userData, null, 2);
  }

  private generateCSV(userData: UserDataExport): string {
    // Convert nested objects to flat CSV
    // Separate files for each entity type
    const csvFiles: Record<string, string> = {};

    csvFiles['user.csv'] = this.objectToCSV([userData.user]);
    csvFiles['verifications.csv'] = this.objectToCSV(userData.verifications);
    csvFiles['attestations.csv'] = this.objectToCSV(userData.attestations);
    // ...

    return csvFiles;
  }

  private async generatePDF(userData: UserDataExport): Promise<Buffer> {
    // Use puppeteer or similar to generate PDF report
    // Include: User profile, verification history, attestations
  }

  private async uploadExport(
    data: string,
    userId: string
  ): Promise<string> {
    // Upload to S3 with pre-signed URL (expires in 7 days)
    const s3Key = `data-exports/${userId}/${Date.now()}.json`;

    await s3.putObject({
      Bucket: process.env.S3_BUCKET!,
      Key: s3Key,
      Body: data,
      ContentType: 'application/json',
      ServerSideEncryption: 'AES256'
    });

    // Generate pre-signed URL (valid for 7 days)
    const downloadUrl = await s3.getSignedUrl('getObject', {
      Bucket: process.env.S3_BUCKET!,
      Key: s3Key,
      Expires: 7 * 24 * 60 * 60 // 7 days
    });

    return downloadUrl;
  }
}
```

**Estimated Effort:** 4-5 days

---

### 6.4 Data Retention Policy Automation

**Status:** ⚠️ Service exists, cron job missing
**Priority:** MEDIUM
**Location:** `lib/services/data-retention.service.ts` + cron job

**Description:**
Automated deletion of expired data per retention policies.

**Current State:**
```typescript
// lib/services/data-retention.service.ts already exists (186 lines)
// Implements:
- scheduleDataDeletion()
- executeScheduledDeletions()
- deleteExpiredBiometricData()
- anonymizeExpiredVerifications()
```

**Missing: Cron Job Setup**
```typescript
// app/api/cron/data-retention/route.ts
import { DataRetentionService } from '@/lib/services/data-retention.service';

export async function GET(request: Request) {
  // Verify cron secret (Vercel Cron protection)
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const retentionService = new DataRetentionService();

  try {
    // Delete biometric data > 90 days old (BIPA compliance)
    await retentionService.deleteExpiredBiometricData();

    // Anonymize verifications > 7 years old (AML retention)
    await retentionService.anonymizeExpiredVerifications();

    // Execute user-requested deletions (GDPR erasure)
    await retentionService.executeScheduledDeletions();

    return Response.json({
      success: true,
      message: 'Data retention policies executed',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Data retention error:', error);
    return Response.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
```

**Vercel Cron Configuration:**
```json
// vercel.json
{
  "crons": [
    {
      "path": "/api/cron/data-retention",
      "schedule": "0 2 * * *"  // Daily at 2 AM UTC
    }
  ]
}
```

**Alternative: GitHub Actions (if not using Vercel)**
```yaml
# .github/workflows/data-retention.yml
name: Data Retention Policy

on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM UTC

jobs:
  cleanup:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger retention API
        run: |
          curl -X GET \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" \
            https://verifyonce.com/api/cron/data-retention
```

**Estimated Effort:** 1-2 days

---

### 6.5 Biometric Data 90-Day Auto-Deletion (BIPA Compliance)

**Status:** ⚠️ Database schema ready, deletion logic in retention service
**Priority:** HIGH (Legal requirement - Illinois BIPA)
**Location:** Already in `data-retention.service.ts`

**Current Implementation:**
```typescript
// lib/services/data-retention.service.ts (lines 115-145)
async deleteExpiredBiometricData(): Promise<number> {
  const now = new Date();

  const expiredBiometrics = await this.biometricDataRepository.findExpired(now);

  for (const biometric of expiredBiometrics) {
    // Permanent deletion (not soft delete)
    await this.biometricDataRepository.hardDelete(biometric.id);

    await this.auditService.log({
      userId: biometric.userId,
      action: AuditAction.BIOMETRIC_DELETED,
      resourceType: 'biometric_data',
      resourceId: biometric.id,
      metadata: {
        reason: 'BIPA_90_DAY_EXPIRY',
        deleteAt: biometric.deleteAt,
        actualDeletion: now
      }
    });
  }

  return expiredBiometrics.length;
}
```

**Status:** ✅ Already implemented, just needs cron job (see 6.4)

---

## Summary & Effort Estimates

| Category | Feature | Priority | Estimated Effort | Status |
|----------|---------|----------|------------------|--------|
| **UI Components** | Attestation Dashboard | HIGH | 3-5 days | ❌ |
| | QR Code Viewer | HIGH | 1-2 days | ❌ |
| | Document Viewer | MEDIUM | 3-4 days | ⚠️ Partial |
| | Sharing Interface | HIGH | 4-5 days | ❌ |
| | Admin Panel | HIGH | 10-14 days | ❌ |
| | Risk Dashboard | MEDIUM | 5-7 days | ❌ |
| | GDPR Data Rights UI | MEDIUM | 4-5 days | ⚠️ Backend ready |
| **Storage** | Arweave Integration | HIGH | 5-7 days | ⚠️ Placeholder |
| | IPFS Integration | MEDIUM | 3-4 days | ❌ |
| **Privacy** | Zero-Knowledge Proofs | MEDIUM | 10-14 days | ❌ |
| | Selective Disclosure UI | MEDIUM | 3-4 days | ❌ |
| | HSM Integration | LOW | 5-7 days | ❌ |
| | Multi-Sig Wallets | LOW | 7-10 days | ❌ |
| **Blockchain** | Complete SAS Integration | CRITICAL | 7-10 days | ⚠️ Placeholder |
| | Transaction Signing | HIGH | 3-4 days | ❌ |
| | Gas Fee Estimation | MEDIUM | 2-3 days | ❌ |
| | Transaction Retry Logic | MEDIUM | 2-3 days | ❌ |
| | Confirmation Monitoring | MEDIUM | 2-3 days | ❌ |
| | Network Switching | MEDIUM | 1-2 days | ⚠️ Partial |
| **SDK/Integration** | JavaScript SDK | HIGH | 5-7 days | ❌ |
| | Verification Widget | HIGH | 7-10 days | ❌ |
| | Webhook System | HIGH | 5-7 days | ❌ |
| | API Key Auth | HIGH | 5-7 days | ❌ |
| | Rate Limiting | HIGH | 2-3 days | ❌ |
| **Compliance** | AML Screening | HIGH | 7-10 days | ❌ |
| | GDPR Data Export | MEDIUM | 4-5 days | ⚠️ Partial |
| | Data Retention Cron | MEDIUM | 1-2 days | ⚠️ Service ready |
| | BIPA Auto-Delete | HIGH | 0 days | ✅ Done |

---

## Total Effort Estimate

- **Critical Priority (Must Have):** ~60-75 days
- **High Priority (Should Have):** ~45-60 days
- **Medium Priority (Nice to Have):** ~40-55 days
- **Low Priority (Future):** ~15-20 days

**Total:** ~160-210 days (6-8 months with 1 developer)

---

## Recommended Implementation Order

### Phase 4 (Immediate - 4-6 weeks)
1. Complete SAS Integration (CRITICAL)
2. Arweave Storage (HIGH)
3. Attestation Dashboard + QR Codes (HIGH)
4. Admin Panel (HIGH)
5. Transaction Signing Flow (HIGH)

### Phase 5 (Next - 6-8 weeks)
1. JavaScript SDK (HIGH)
2. Verification Widget (HIGH)
3. API Key Authentication (HIGH)
4. Webhook System (HIGH)
5. AML Screening Integration (HIGH)
6. Rate Limiting (HIGH)

### Phase 6 (Later - 8-10 weeks)
1. Document Viewer with Decryption
2. Sharing Interface with Selective Disclosure
3. GDPR Data Export Automation
4. Data Retention Cron Jobs
5. Risk Dashboard
6. IPFS Integration
7. Gas Fee Estimation
8. Transaction Retry Logic
9. Network Switching

### Future Enhancements (Post-Launch)
1. Zero-Knowledge Proofs
2. HSM Integration
3. Multi-Signature Wallets
4. Advanced fraud detection ML models

---

## Notes

- All estimates assume a single experienced full-stack developer
- Testing time not included (add ~30% for comprehensive tests)
- Documentation time not included (add ~20% for user + developer docs)
- Some features can be parallelized with multiple developers

---

**Document End**
