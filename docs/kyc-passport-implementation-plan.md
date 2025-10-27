# VerifyOnce - Implementation Plan

## Project Overview

VerifyOnce is a universal identity verification platform that issues reusable digital identity attestations via Solana Attestation Service (SAS), serving both crypto-native users and mainstream consumers. Enables "verify once, use everywhere" functionality across Web3 applications, fintech platforms, and traditional services requiring identity verification.

### Key Benefits
- **Reusable Credentials**: Users verify identity once, use across multiple platforms
- **Universal Access**: Serves both crypto-native users (external wallets) and mainstream users (email/social login)
- **Privacy-Preserving**: Zero-knowledge proofs and selective disclosure
- **Compliance-First**: Built for regulatory requirements and audit trails
- **Interoperable**: Works with any application integrating SAS
- **Massive Market**: Targets 10x larger non-crypto user base alongside existing Web3 users

## Architecture Overview

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Privy Auth    │────│     VerifyOnce   │────│ Third-Party KYC │
│  • Email/Social │    │  (Our App)       │    │ Providers       │
│  • External     │    │                  │    │ (Civic, SumSub) │
│    Wallets      │    │                  │    │                 │
│  • Embedded     │    │                  │    │                 │
│    Wallets      │    │                  │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │ Solana Attestation│
                       │ Service (SAS)     │
                       └──────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │ Consuming Apps   │
                       │ • Crypto Platforms│
                       │ • Fintech Apps   │
                       │ • Traditional Apps│
                       └──────────────────┘
```

## Complete User Flow

### Phase 1: User Authentication & Onboarding

#### **Two User Paths:**

**Path A: Non-Crypto Users (Mainstream Market)**
1. **Simple Login**
   - User visits VerifyOnce website
   - Clicks "Verify My Identity" (no crypto terminology)
   - Chooses: Email, Phone, Google, Apple, or Facebook login
   - Privy automatically creates embedded Solana wallet behind the scenes
   - User doesn't see wallet complexity - just a clean identity verification flow

**Path B: Crypto-Native Users**
1. **Wallet Connection**
   - User clicks "Connect Wallet"
   - Privy supports external wallets: Phantom, Solflare, Backpack, etc.
   - Familiar Web3 connection flow for existing Solana users
   - Links existing wallet to verification process

2. **Unified Experience**
   - Both paths lead to same verification level selection
   - Same KYC flow regardless of authentication method
   - Both receive identical SAS attestations linked to their Solana address

### Phase 2: Identity Document Collection
3. **Document Upload Interface**
   - Guided UI for document capture
   - Supported documents: Passport, Driver's License, National ID
   - Real-time document validation (blur detection, completeness check)
   - OCR extraction of key information (name, DOB, address, ID number)

4. **Biometric Verification**
   - Live selfie capture with liveness detection
   - Face matching against government ID photo
   - Anti-spoofing measures (blink detection, head movement)

5. **Address Verification** (Enhanced/Institutional levels)
   - Upload utility bill, bank statement, or lease agreement
   - Address matching against government ID
   - Date validation (document must be recent)

### Phase 3: Third-Party KYC Processing
6. **Provider Integration**
   - VerifyOnce routes documents to appropriate KYC provider
   - **Civic**: Government ID verification and AML screening
   - **SumSub**: Document authentication and fraud detection
   - **Onfido**: Biometric verification and identity validation

7. **Verification Process**
   - Document authenticity checks
   - Biometric face matching
   - AML/sanctions list screening
   - Address verification
   - Fraud risk assessment
   - Geographic compliance verification

8. **Real-time Status Updates**
   - WebSocket connection for live status updates
   - Progress indicators for each verification step
   - Estimated completion time display

### Phase 4: Review & Quality Assurance
9. **Automated Decision Engine**
   - Risk scoring algorithm processes all verification results
   - Auto-approval for low-risk, complete verifications
   - Flagging system for edge cases or high-risk profiles

10. **Manual Review Workflow** (when needed)
    - Compliance officer dashboard for flagged cases
    - Document review with annotation tools
    - Communication system for requesting additional documents
    - Final approval/rejection with detailed reasoning

### Phase 5: Attestation Creation & Issuance
11. **SAS Attestation Generation**
    ```typescript
    const attestationData = {
      verificationLevel: "enhanced", // basic, enhanced, institutional
      issuedAt: Date.now(),
      expiresAt: Date.now() + (365 * 24 * 60 * 60 * 1000), // 1 year
      jurisdiction: "US",
      amlCompliant: true,
      riskScore: "low",
      verificationProvider: "civic",
      documentTypes: ["passport", "utility_bill"],
      biometricVerified: true
    }
    ```

12. **Attestation Signing & Storage**
    - VerifyOnce signs attestation with private key
    - Attestation reference stored in user's wallet
    - Metadata stored on IPFS for decentralization
    - Database record for platform management

### Phase 6: User Dashboard & Management
13. **Attestation Dashboard**
    - View all issued attestations
    - Check expiration dates and renewal options
    - Generate QR codes for easy sharing
    - Privacy controls for selective disclosure

14. **Attestation Sharing**
    - QR code generation for mobile verification
    - Deep links for direct app integration
    - Privacy settings to control data sharing
    - Revocation capabilities if needed

### Phase 7: Third-Party Consumption
15. **App Integration Flow**
    ```typescript
    // Consuming app requests KYC verification
    const kycAttestation = await sasSDK.requestAttestation({
      walletAddress: userWallet.publicKey,
      requiredLevel: "enhanced",
      requiredClaims: ["amlCompliant", "jurisdiction"]
    });
    
    if (kycAttestation.verified) {
      // Grant access to app features
      enableTradingFeatures(user);
    }
    ```

## Technical Implementation Phases

### Phase 1: Core Infrastructure Setup (Weeks 1-2)
**Deliverables:**
- [ ] Solana development environment setup
- [ ] Next.js frontend with Privy SDK integration
- [ ] Node.js/TypeScript backend with Express
- [ ] PostgreSQL database setup with user management
- [ ] SAS SDK integration and testing
- [ ] Privy authentication setup (embedded + external wallets)

**Technical Stack:**
```json
{
  "frontend": {
    "framework": "Next.js 14",
    "styling": "Tailwind CSS",
    "authentication": "@privy-io/react-auth",
    "ui": "Radix UI components",
    "wallet": "Privy (embedded + external wallets)"
  },
  "backend": {
    "runtime": "Node.js 20",
    "framework": "Express.js",
    "language": "TypeScript",
    "validation": "Zod",
    "authentication": "Privy JWT + wallet verification"
  },
  "database": {
    "primary": "PostgreSQL 15",
    "orm": "Prisma",
    "cache": "Redis",
    "storage": "IPFS (via Pinata)"
  },
  "blockchain": {
    "network": "Solana Mainnet/Devnet",
    "attestation": "Solana Attestation Service",
    "rpc": "Helius/QuickNode",
    "wallet_infrastructure": "Privy"
  }
}
```

### Phase 2: KYC Provider Integration (Weeks 3-4)
**Deliverables:**
- [ ] Civic API integration for government ID verification
- [ ] SumSub API integration for document authentication
- [ ] Onfido API integration for biometric verification
- [ ] Document upload system with encryption
- [ ] OCR integration for data extraction
- [ ] Webhook handlers for async verification results

**Integration Examples:**
```typescript
// Civic Integration
const civicClient = new CivicClient({
  apiKey: process.env.CIVIC_API_KEY,
  environment: 'production'
});

const verificationResult = await civicClient.verifyIdentity({
  documents: [passportImage, selfieImage],
  userConsent: true
});

// SumSub Integration
const sumsub = new SumsubClient({
  secretKey: process.env.SUMSUB_SECRET_KEY,
  appToken: process.env.SUMSUB_APP_TOKEN
});

const applicant = await sumsub.createApplicant({
  externalUserId: user.privy_user_id, -- Use Privy ID for KYC providers
  levelName: 'basic-kyc-level'
});
```

### Phase 3: User Interface & Experience (Weeks 5-6)
**Deliverables:**
- [ ] Responsive verification flow UI
- [ ] Document capture with camera integration
- [ ] Real-time progress indicators
- [ ] Error handling and user feedback
- [ ] Mobile-optimized experience
- [ ] Accessibility compliance (WCAG 2.1)

**UI Components:**
```typescript
// Document Upload Component
const DocumentUpload = ({ onUpload, documentType }) => {
  const [preview, setPreview] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const handleCapture = async (file) => {
    setIsProcessing(true);
    const ocrResult = await extractDocumentData(file);
    onUpload({ file, ocrData: ocrResult });
    setIsProcessing(false);
  };
  
  return (
    <div className="document-upload">
      <CameraCapture onCapture={handleCapture} />
      <ValidationFeedback ocrData={ocrResult} />
    </div>
  );
};
```

### Phase 4: Attestation System (Weeks 7-8)
**Deliverables:**
- [ ] SAS schema creation for KYC attestations
- [ ] Attestation generation and signing infrastructure
- [ ] Expiration and renewal management
- [ ] Attestation revocation system
- [ ] Batch processing for high volume
- [ ] Audit trail and compliance logging

**Attestation Schema:**
```typescript
const KYC_SCHEMA = {
  name: "kyc_verification",
  version: "1.0.0",
  fields: [
    { name: "verificationLevel", type: "string", required: true },
    { name: "issuedAt", type: "timestamp", required: true },
    { name: "expiresAt", type: "timestamp", required: true },
    { name: "jurisdiction", type: "string", required: true },
    { name: "amlCompliant", type: "boolean", required: true },
    { name: "riskScore", type: "string", required: true },
    { name: "verificationProvider", type: "string", required: true },
    { name: "documentTypes", type: "array", required: true },
    { name: "biometricVerified", type: "boolean", required: true }
  ]
};

const createAttestation = async (userData, verificationResult) => {
  const attestation = await sasSDK.createAttestation({
    schema: KYC_SCHEMA,
    subject: userData.walletAddress,
    data: {
      verificationLevel: userData.selectedLevel,
      issuedAt: Date.now(),
      expiresAt: calculateExpiration(userData.selectedLevel),
      jurisdiction: verificationResult.jurisdiction,
      amlCompliant: verificationResult.amlStatus === 'clear',
      riskScore: verificationResult.riskScore,
      verificationProvider: verificationResult.provider,
      documentTypes: verificationResult.documentsVerified,
      biometricVerified: verificationResult.biometricMatch
    }
  });
  
  return attestation;
};
```

### Phase 5: Dashboard & Management (Weeks 9-10)
**Deliverables:**
- [ ] User dashboard for attestation management
- [ ] QR code generation for mobile sharing
- [ ] Privacy controls and selective disclosure
- [ ] Renewal notifications and workflow
- [ ] Admin dashboard for platform management
- [ ] Analytics and reporting tools

## Database Schema Design

```sql
-- Users table (updated for Privy)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  privy_user_id VARCHAR(255) UNIQUE NOT NULL, -- Privy's unique user ID
  wallet_address VARCHAR(44) UNIQUE NOT NULL, -- Solana wallet address from Privy
  auth_method VARCHAR(50) NOT NULL, -- 'email', 'wallet', 'google', 'apple', 'sms'
  wallet_type VARCHAR(20) NOT NULL, -- 'embedded' or 'external'
  email VARCHAR(255),
  phone VARCHAR(20),
  is_crypto_native BOOLEAN DEFAULT FALSE, -- Track user segment for analytics
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Verifications table
CREATE TABLE verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  verification_level VARCHAR(20) NOT NULL, -- basic, enhanced, institutional
  status VARCHAR(20) NOT NULL, -- pending, processing, approved, rejected
  provider VARCHAR(50) NOT NULL, -- civic, sumsub, onfido
  provider_reference VARCHAR(255),
  documents_uploaded JSONB,
  verification_result JSONB,
  risk_score VARCHAR(10),
  reviewed_by UUID,
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Attestations table
CREATE TABLE attestations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  verification_id UUID REFERENCES verifications(id),
  attestation_id VARCHAR(255) UNIQUE NOT NULL, -- SAS attestation ID
  schema_id VARCHAR(255) NOT NULL,
  attestation_data JSONB NOT NULL,
  signature TEXT NOT NULL,
  issued_at TIMESTAMP NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  revoked_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Audit logs table
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(50) NOT NULL,
  resource_type VARCHAR(50) NOT NULL,
  resource_id VARCHAR(255),
  details JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## API Design

### REST API Endpoints

```typescript
// Authentication (Privy-handled)
POST /api/auth/privy-login
POST /api/auth/refresh-token
POST /api/auth/logout

// User Management
GET /api/users/profile
PUT /api/users/profile
DELETE /api/users/account

// Verification Flow
POST /api/verifications/start
POST /api/verifications/:id/documents
GET /api/verifications/:id/status
POST /api/verifications/:id/submit
GET /api/verifications/:id/result

// Attestations
GET /api/attestations
GET /api/attestations/:id
POST /api/attestations/:id/revoke
POST /api/attestations/:id/renew
GET /api/attestations/:id/qr-code

// Third-party Integration
POST /api/integrations/verify-attestation
GET /api/integrations/schema
```

### WebSocket Events

```typescript
// Real-time verification updates
interface VerificationUpdate {
  verificationId: string;
  status: 'pending' | 'processing' | 'approved' | 'rejected';
  step: string;
  progress: number;
  message?: string;
}

// Client subscribes to updates
ws.on('verification_update', (update: VerificationUpdate) => {
  updateUIProgress(update);
});
```

## Security & Compliance

### Security Measures
- **Encryption**: AES-256 for data at rest, TLS 1.3 for data in transit
- **Key Management**: AWS KMS or HashiCorp Vault for private key storage
- **Access Control**: Role-based access control with JWT tokens
- **Rate Limiting**: API rate limiting and DDoS protection
- **Input Validation**: Comprehensive input sanitization and validation
- **Audit Logging**: Complete audit trail for all user actions

### Compliance Requirements
- **GDPR**: Right to deletion, data portability, consent management
- **CCPA**: California Consumer Privacy Act compliance
- **SOC 2 Type II**: Security, availability, and confidentiality controls
- **AML/KYC**: Anti-money laundering and know-your-customer regulations
- **Data Retention**: Configurable retention policies per jurisdiction

### Privacy Controls
```typescript
const privacySettings = {
  dataMinimization: true, // Only collect necessary data
  purposeLimitation: true, // Use data only for stated purpose
  storageMinimization: true, // Delete data when no longer needed
  userControl: {
    viewData: true, // Users can view their data
    exportData: true, // Users can export their data
    deleteData: true, // Users can request deletion
    consentManagement: true // Granular consent controls
  }
};
```

## Deployment & DevOps

### Infrastructure Architecture
```yaml
# docker-compose.yml
version: '3.8'
services:
  frontend:
    build: ./frontend
    ports: ["3000:3000"]
    environment:
      - NEXT_PUBLIC_API_URL=https://api.verifyonce.io
      
  backend:
    build: ./backend
    ports: ["4000:4000"]
    environment:
      - DATABASE_URL=postgresql://...
      - REDIS_URL=redis://...
      - SAS_PRIVATE_KEY=...
      
  database:
    image: postgres:15
    volumes: ["postgres_data:/var/lib/postgresql/data"]
    
  redis:
    image: redis:7-alpine
    volumes: ["redis_data:/data"]
```

### CI/CD Pipeline
```yaml
# .github/workflows/deploy.yml
name: Deploy VerifyOnce
on:
  push:
    branches: [main]
    
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test
      - run: npm run lint
      - run: npm run type-check
      
  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to production
        run: |
          docker build -t verifyonce .
          docker push registry.digitalocean.com/verifyonce/app
          kubectl apply -f k8s/
```

## Business Model & Revenue Streams

### Pricing Strategy
```typescript
const pricingTiers = {
  basic: {
    price: 3, // USD per verification (competitive for mass market)
    targetMarket: "Non-crypto users, basic fintech apps",
    features: [
      "Government ID verification",
      "Basic AML screening",
      "Email/social login",
      "1-year attestation validity"
    ]
  },
  enhanced: {
    price: 12,
    targetMarket: "Crypto platforms, advanced fintech",
    features: [
      "All Basic features",
      "Address verification",
      "Enhanced AML screening",
      "Biometric verification",
      "External wallet support",
      "2-year attestation validity"
    ]
  },
  institutional: {
    price: 45,
    targetMarket: "Exchanges, banks, enterprise",
    features: [
      "All Enhanced features",
      "Institution-grade compliance",
      "Custom attestation schemas",
      "Bulk verification tools",
      "Priority support",
      "5-year attestation validity"
    ]
  }
};
```

### Revenue Projections
- **Year 1**: $300K revenue
  - 60,000 basic verifications @ $3 (non-crypto users)
  - 5,000 enhanced verifications @ $12 (crypto users)
  - 200 institutional verifications @ $45
- **Year 2**: $1.2M revenue
  - 200,000 basic + 20,000 enhanced + 1,000 institutional
  - API partnerships and white-label deals
- **Year 3**: $5M revenue
  - 800,000 basic + 50,000 enhanced + 5,000 institutional
  - Enterprise clients, international expansion

## Timeline & Milestones

### Phase 1: Foundation (Weeks 1-2)
- ✅ Environment setup and basic infrastructure
- ✅ Privy authentication integration
- ✅ Database design and setup
- ✅ Embedded + external wallet support

### Phase 2: Core Features (Weeks 3-6)
- 🔄 KYC provider integrations
- 🔄 Document upload and processing
- 🔄 User interface development
- 🔄 Verification workflow implementation

### Phase 3: Attestation System (Weeks 7-8)
- ⏳ SAS integration and schema creation
- ⏳ Attestation generation and signing
- ⏳ Expiration and renewal management

### Phase 4: Dashboard & Management (Weeks 9-10)
- ⏳ User dashboard development
- ⏳ Admin panel for platform management
- ⏳ QR code generation and sharing

### Phase 5: Production Deployment (Weeks 11-12)
- ⏳ Security audit and penetration testing
- ⏳ Performance optimization and load testing
- ⏳ Production deployment and monitoring
- ⏳ Documentation and API reference

## Success Metrics

### Technical KPIs
- **Verification Success Rate**: >95%
- **Average Verification Time**: <30 minutes
- **API Response Time**: <200ms
- **System Uptime**: 99.9%
- **Security Incidents**: 0

### Business KPIs
- **Monthly Active Users**: Track growth across both user segments
- **Conversion Rate**: Registration to completed verification (by segment)
- **Customer Acquisition Cost**: Marketing efficiency for crypto vs non-crypto channels
- **Revenue per User**: Average revenue per verification (by segment)
- **Partner Integrations**: Number of consuming applications (fintech + crypto)
- **Market Penetration**: % of crypto vs non-crypto users
- **Cross-Segment Growth**: Non-crypto users adopting crypto features

## Risk Management

### Technical Risks
- **KYC Provider Downtime**: Multiple provider fallback system
- **Blockchain Network Issues**: Multi-RPC endpoint strategy
- **Data Breaches**: End-to-end encryption and security audits
- **Scalability Issues**: Microservices architecture and auto-scaling

### Business Risks
- **Regulatory Changes**: Legal compliance monitoring and adaptation
- **Competition**: Continuous feature development and differentiation
- **Market Adoption**: Strategic partnerships and developer outreach
- **Revenue Model**: Diversified pricing and enterprise solutions

## Next Steps

1. **Review and Approval**: Stakeholder review of implementation plan
2. **Team Assembly**: Hire developers, compliance officer, security expert
3. **Vendor Selection**: Choose KYC providers and infrastructure partners
4. **Development Kickoff**: Begin Phase 1 implementation
5. **Legal Framework**: Establish terms of service, privacy policy, compliance procedures

---

## Market Opportunity Analysis

### Target Market Segmentation

**Segment 1: Non-Crypto Users (Primary Growth Market)**
- **Size**: 95% of potential users (mainstream consumers)
- **Need**: Simple identity verification for fintech, e-commerce, age verification
- **Pain Points**: Complex crypto interfaces, seed phrases, wallet management
- **Solution**: Email/social login → instant embedded wallet + KYC attestation
- **Examples**: Virtual credit card users, online banking, gig workers, e-commerce

**Segment 2: Crypto-Native Users (Established Market)**
- **Size**: 5% but high-value users
- **Need**: Reusable KYC across DeFi platforms
- **Pain Points**: Repeated verification, fragmented compliance
- **Solution**: Connect existing wallet + KYC attestation
- **Examples**: DeFi traders, NFT collectors, Web3 developers

### Competitive Advantages

1. **Universal Access**: Only solution serving both crypto and non-crypto users
2. **Massive TAM**: 20x larger addressable market than crypto-only solutions
3. **Network Effects**: More users = more valuable to consuming applications
4. **Future-Proof**: As traditional apps adopt Web3, users already have attestations

### Strategic Partnerships

**Fintech Integration Partners:**
- Virtual credit card providers (competing with Solflare's offering)
- Neobanks and digital wallets
- E-commerce platforms
- Gig economy platforms

**Crypto Ecosystem Partners:**
- DeFi lending protocols
- DEX platforms
- NFT marketplaces
- Web3 gaming platforms

## Additional Technical Considerations

### Privy Configuration Best Practices

```typescript
// Optimal Privy configuration for dual-market approach
const privyConfig = {
  appId: process.env.NEXT_PUBLIC_PRIVY_APP_ID,
  config: {
    appearance: {
      theme: 'light',
      accentColor: '#6366F1',
      logo: 'https://yourapp.com/logo.png',
    },
    // Enable embedded wallets for non-crypto users
    embeddedWallets: {
      createOnLogin: 'users-without-wallets',
      requireUserPasswordOnCreate: false,
      priceDisplay: 'hidden', // Hide gas costs from mainstream users
    },
    // Support external wallets for crypto users
    externalWallets: {
      solana: {
        connectors: ['phantom', 'solflare', 'backpack', 'coinbase_wallet']
      }
    },
    // Multiple login methods for broad appeal
    loginMethods: ['email', 'sms', 'google', 'apple', 'discord', 'wallet'],
    // Enhanced security for KYC platform
    mfa: {
      noPromptOnMfaRequired: false,
    }
  }
};
```

### User Segmentation Strategy

```typescript
interface UserSegment {
  segment: 'crypto_native' | 'mainstream_consumer';
  indicators: string[];
  onboardingFlow: 'simplified' | 'crypto_aware';
  pricing: 'volume' | 'premium';
}

const segmentUser = (privyUser: User): UserSegment => {
  const hasExternalWallet = privyUser.wallet?.walletClientType !== 'embedded';
  const authMethod = privyUser.linkedAccounts[0].type;
  
  if (hasExternalWallet || authMethod === 'wallet') {
    return {
      segment: 'crypto_native',
      indicators: ['external_wallet', 'web3_referrer'],
      onboardingFlow: 'crypto_aware',
      pricing: 'premium'
    };
  }
  
  return {
    segment: 'mainstream_consumer',
    indicators: ['social_login', 'email_signup'],
    onboardingFlow: 'simplified',
    pricing: 'volume'
  };
};
```

### Implementation Strategy

#### Phase 0: Market Validation (Weeks -2 to 0)
- [ ] Survey non-crypto users about KYC pain points
- [ ] Interview fintech companies about compliance costs
- [ ] Validate pricing with potential enterprise customers
- [ ] Analyze competitor KYC conversion rates

#### Updated Development Phases

**Phase 1: Privy Integration & Dual-Path Setup (Weeks 1-2)**
- [ ] Privy SDK integration with embedded wallet config
- [ ] Dual authentication flow (email/social + wallet)
- [ ] User segmentation and analytics tracking
- [ ] A/B testing infrastructure for conversion optimization

**Phase 2: KYC Provider Integration (Weeks 3-4)**
- [ ] Civic, SumSub, Onfido API integration
- [ ] Document processing pipeline
- [ ] Risk scoring for different user segments
- [ ] Compliance reporting for both crypto and traditional regulations

**Phase 3: SAS Attestation System (Weeks 5-6)**
- [ ] Solana Attestation Service integration
- [ ] Schema design for universal attestations
- [ ] Attestation issuance for both user types
- [ ] Cross-platform verification API

**Phase 4: User Experience Optimization (Weeks 7-8)**
- [ ] Mobile-first design for mainstream users
- [ ] Simplified onboarding flow
- [ ] Educational content for non-crypto users
- [ ] Crypto-native dashboard for power users

**Phase 5: Market Launch & Partnerships (Weeks 9-12)**
- [ ] Fintech partnership integrations
- [ ] Crypto ecosystem integrations
- [ ] Marketing campaigns for both segments
- [ ] Analytics and conversion optimization

---

*This implementation plan serves as a comprehensive roadmap for building VerifyOnce, the universal identity verification platform that bridges traditional and crypto markets using Privy authentication and Solana Attestation Service. The dual-market approach positions VerifyOnce for maximum growth and network effects across both user segments.*