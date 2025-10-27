# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**VerifyOnce** is a universal identity verification platform that issues reusable digital identity attestations via Solana Attestation Service (SAS). The platform serves both crypto-native users (external wallets) and mainstream consumers (email/social login), enabling "verify once, use everywhere" functionality across Web3 applications, fintech platforms, and traditional services.

### Key Differentiators
- **Dual Market Approach**: Targets 10x larger non-crypto user base alongside crypto users
- **Privy Authentication**: Embedded wallets for mainstream users + external wallet support for crypto users
- **Blockchain Attestations**: Solana Attestation Service for verifiable, reusable KYC credentials
- **Privacy-Preserving**: Zero-knowledge proofs and selective disclosure capabilities

## Technology Stack

- **Frontend**: Next.js 15 with App Router, React 19, TypeScript
- **Styling**: Tailwind CSS 4 with @tailwindcss/postcss
- **Authentication**: Privy (embedded + external Solana wallets)
- **Blockchain**: Solana Attestation Service (SAS)
- **Database**: PostgreSQL with Prisma ORM (planned)
- **File Storage**: Arweave for permanent document storage (planned)
- **KYC Provider**: Stripe Identity ($1.50/verification flat rate)

## Development Commands

```bash
# Start development server with Turbopack
npm run dev

# Build for production with Turbopack
npm run build

# Start production server
npm start
```

**Note**: This project uses Next.js 15's Turbopack by default for faster builds.

## Architecture Pattern

The project follows **Repository & Service Pattern** for clean separation of concerns:

```
Repositories: Database interactions (Prisma)
Services: Business logic and blockchain operations
Controllers: HTTP requests/responses (Next.js API routes)
```

### Planned Directory Structure

```
src/
├── app/                  # Next.js App Router pages
│   ├── api/             # API routes
│   │   ├── auth/        # Privy authentication endpoints
│   │   ├── verifications/ # KYC verification flow
│   │   ├── attestations/  # SAS attestation management
│   │   └── documents/   # Document upload/management
│   └── dashboard/       # User dashboard
├── components/          # React components
│   ├── auth/           # Authentication UI
│   ├── verification/   # KYC flow components
│   ├── documents/      # Document upload/display
│   └── ui/             # Reusable UI components
├── lib/                # Configuration and utilities
│   ├── prisma/         # Prisma client and schema
│   ├── solana/         # SAS and Solana clients
│   └── privy/          # Privy configuration
├── repositories/       # Database interaction layer
│   └── implementations/
├── services/           # Business logic layer
│   └── implementations/
└── types/             # TypeScript interfaces
```

## Database Schema

See `docs/implementation_plan.md` and `docs/kyc-passport-implementation-plan.md` for complete Prisma schema definitions covering:

- **Users**: Privy integration with dual wallet support (embedded + external)
- **Verifications**: Multi-level KYC (basic, enhanced, institutional)
- **Attestations**: SAS attestation records with expiration management
- **Documents**: Encrypted document storage with blockchain references
- **Permissions**: Granular sharing and access control
- **AuditLogs**: Complete audit trail for compliance

## Key Implementation Details

### Privy Authentication Strategy

The platform uses Privy to serve two distinct user segments:

**Mainstream Users (Non-Crypto)**:
- Email, SMS, Google, Apple, Facebook login
- Automatic embedded Solana wallet creation
- Hide blockchain complexity from UI
- Simple "Verify My Identity" flow

**Crypto-Native Users**:
- External wallet connection (Phantom, Solflare, Backpack)
- Familiar Web3 connection flow
- Power user features and controls

### User Segmentation

Track and optimize for both user segments:
```typescript
// Detect user segment based on authentication method
const isCryptoNative = privyUser.wallet?.walletClientType !== 'embedded';
```

### KYC Provider: Stripe Identity

**Current Implementation**: Stripe Identity (switched from Civic after discovering Civic Pass is a decentralized identity solution, not a traditional KYC API)

**Why Stripe Identity**:
- Flat $1.50/verification pricing (all tiers)
- Excellent margins: 58-93% depending on tier
- 100+ countries supported
- Built-in liveness detection and fraud prevention
- Industry-leading reliability and developer experience

**Limitations**:
- No native AML/sanctions screening (can add dedicated AML provider if needed for institutional tier)

**Setup**: See `docs/stripe-identity-setup-guide.md` for complete instructions

### Verification Levels

Three tiers of KYC verification:
1. **Basic** ($5): Government ID verification | 58% margin
2. **Enhanced** ($15): + Selfie + Address verification | 84% margin
3. **Institutional** ($50): + Enhanced compliance | 93% margin

### SAS Attestation Schema

Attestations include:
- `verificationLevel`: basic, enhanced, institutional
- `jurisdiction`: User's country/region
- `amlCompliant`: AML screening result
- `riskScore`: Risk assessment
- `biometricVerified`: Face match confirmation
- `issuedAt`, `expiresAt`: Validity period

## API Routes (Planned)

### Authentication
- `POST /api/auth/privy-login` - Privy authentication
- `GET /api/auth/me` - Get current user profile

### Verification Flow
- `POST /api/verifications/start` - Begin verification
- `POST /api/verifications/:id/documents` - Upload documents
- `GET /api/verifications/:id/status` - Check status
- `POST /api/verifications/:id/submit` - Submit for review

### Attestations
- `GET /api/attestations` - List user attestations
- `GET /api/attestations/:id` - Get attestation details
- `POST /api/attestations/:id/revoke` - Revoke attestation
- `GET /api/attestations/:id/qr-code` - Generate QR code

### Third-Party Integration
- `POST /api/integrations/verify-attestation` - Verify attestation externally

## Security & Compliance

### Data Protection
- AES-256 encryption for data at rest
- TLS 1.3 for data in transit
- End-to-end encryption for sensitive documents
- Zero-knowledge proofs for privacy-preserving verification

### Compliance Requirements
- **GDPR**: Right to deletion, data portability, consent management
- **CCPA**: California Consumer Privacy Act compliance
- **SOC 2 Type II**: Security, availability, confidentiality controls
- **AML/KYC**: Anti-money laundering and know-your-customer regulations

### Audit Logging
All user actions are logged for compliance:
- Document views, shares, verifications
- IP address and user agent tracking
- Complete audit trail with timestamps

## Development Phases

**Current Status**: Phase 3 Complete, Ready for Stripe Integration & SAS

### Phase 1: Foundation ✅ COMPLETE
- ✅ Next.js project setup with TypeScript
- ✅ Privy authentication integration
- ✅ Database design and Prisma setup
- ✅ GDPR infrastructure (audit logs, consents, data retention)
- ✅ User segmentation (crypto vs mainstream)

### Phase 2: Authentication & User Management ✅ COMPLETE
- ✅ Privy login/signup with dual-segment support
- ✅ User profile management
- ✅ Consent management UI
- ✅ Dashboard with adaptive messaging
- ✅ Onboarding flows (crypto + mainstream)

### Phase 3: KYC Integration & Document Processing ✅ COMPLETE
- ✅ Stripe Identity provider implementation
- ✅ Document upload with encryption (AES-256)
- ✅ 3-step verification wizard UI
- ✅ Real-time status tracking
- ✅ Webhook handling for async results
- ✅ Cost tracking (58-93% margins)

### Phase 4: Testing & Stripe Integration ⏳ NEXT
- ⏳ Obtain Stripe API credentials
- ⏳ Test end-to-end verification flow
- ⏳ Webhook testing and monitoring
- ⏳ Load testing

### Phase 5: Solana Attestation Service ⏳ UPCOMING
- SAS integration and schema creation
- Attestation generation after successful verification
- Attestation management (view, share, revoke)
- QR code generation

### Phase 6: Production Deployment
- Security audit and penetration testing
- Performance optimization
- Production Stripe account setup
- Monitoring and error tracking (Sentry)

## Business Model

### Pricing Strategy & Margins

| Tier | Price | Stripe Cost | Margin | Margin % | Use Case |
|------|-------|-------------|--------|----------|----------|
| **Basic** | $5 | $1.50 | $2.91 | 58% | Mainstream fintech, age verification |
| **Enhanced** | $15 | $1.50 | $12.55 | 84% | Crypto platforms, advanced fintech |
| **Institutional** | $50 | $1.50 | $46.25 | 93% | Exchanges, banks, enterprise |

**Revenue Potential** (conservative estimates):
- 500 Basic + 300 Enhanced + 50 Institutional/month = $9,500 revenue
- Average margin: 79% ($7,533/month profit)
- Scalable to 100K+ verifications/month

### Target Markets
- **Primary**: Non-crypto users (95% of TAM) - fintech, e-commerce, age verification
- **Secondary**: Crypto-native users (5% but high-value) - DeFi, NFT platforms

## Important Files

### Documentation
- `docs/stripe-identity-setup-guide.md` - **START HERE** for Stripe Identity setup
- `docs/stripe-identity-switch-summary.md` - Why we switched from Civic to Stripe
- `docs/verification-workflow-complete.md` - Complete verification workflow guide
- `docs/phase3-implementation-summary.md` - Phase 3 KYC implementation details
- `docs/implementation_plan.md` - Complete technical implementation plan
- `docs/kyc-passport-implementation-plan.md` - Alternative implementation approach
- `docs/kyc-attestation-sharing-guide.md` - Attestation sharing workflows

### Configuration
- `package.json` - Dependencies and scripts
- `tsconfig.json` - TypeScript configuration with path aliases (`@/*`)
- `.env.example` - Environment variables template

## Configuration Notes

### TypeScript
- Path alias: `@/*` maps to project root
- Target: ES2017
- Strict mode enabled

### Next.js
- App Router architecture (not Pages Router)
- Turbopack enabled for dev and build
- Server and Client Components supported

### Tailwind CSS
- Version 4 with new PostCSS plugin architecture
- Custom design system to be implemented

## Testing Strategy (Planned)

### Unit Tests
- Repository layer with mock database
- Service layer with mocked dependencies
- Utility functions
- Blockchain integration with devnet

### Integration Tests
- API endpoint testing
- Database migrations
- Privy authentication flows
- Solana transaction flows

### E2E Tests
- Complete user verification workflows
- Document issuance and verification
- Sharing and permissions
- Cross-browser compatibility

## Deployment Architecture (Planned)

- **Frontend**: Vercel for Next.js deployment
- **Database**: PostgreSQL on AWS RDS or Railway
- **File Storage**: Arweave for permanent document storage
- **Blockchain**: Solana mainnet with Helius/QuickNode RPC
- **Monitoring**: Datadog or New Relic
- **Error Tracking**: Sentry

## Success Metrics

### Technical KPIs
- Verification success rate: >95%
- Average verification time: <30 minutes
- API response time: <200ms
- System uptime: 99.9%

### Business KPIs
- Monthly active users (by segment)
- Conversion rate (registration → completion)
- Revenue per user (by tier)
- Partner integrations (consuming applications)
