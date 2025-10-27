# Phase 4 Readiness Checklist - Solana Attestation Service

**Phase 3 Status**: ✅ COMPLETE (with approved divergence)
**Phase 4 Objective**: Integrate Solana Attestation Service (SAS) for on-chain identity attestations
**Target Start Date**: After Stripe credentials obtained and Phase 3 fully tested

---

## Phase 3 Prerequisites (Must Complete First)

### ✅ Phase 3 Completed Items:
- [x] Database initialized and schema deployed
- [x] Biometric consent flow implemented
- [x] Document upload with AES-256 encryption
- [x] Stripe Identity provider integrated
- [x] Verification workflow (3-step wizard)
- [x] Status tracking with auto-refresh
- [x] Webhook handling for Stripe callbacks
- [x] Audit logging for all actions
- [x] All repositories and services implemented

### ⏳ Phase 3 Pending Items (Critical for Phase 4):

- [ ] **Stripe API Credentials Obtained**
  - Get test mode API keys from Stripe Dashboard
  - Configure webhook secret
  - Update `.env.local` with credentials
  - **Estimated Time**: 20 minutes
  - **Blocking**: Yes - need working verification before attestations

- [ ] **End-to-End Verification Tested**
  - Upload test documents
  - Complete verification flow
  - Verify webhook callbacks work
  - Confirm status updates correctly
  - **Estimated Time**: 2-3 hours
  - **Blocking**: Yes - attestations depend on successful verifications

- [ ] **First Successful Verification Completed**
  - At least 1 Basic tier verification
  - At least 1 Enhanced tier verification (with biometric)
  - Verify cost tracking logs correctly
  - **Estimated Time**: 30 minutes (after Stripe configured)
  - **Blocking**: Yes - need to test full flow before adding attestations

**Action**: Complete these 3 items before starting Phase 4

---

## Phase 4 Requirements

### What Phase 4 Will Build:

Based on engineering plan (Week 8-10), Phase 4 includes:

1. **Solana Client Setup**
   - Connection to Solana RPC
   - Issuer keypair management
   - Transaction signing

2. **Attestation Service**
   - On-chain attestation creation
   - Attestation schema definition
   - Hash-based privacy (no PII on-chain)
   - Signature generation

3. **Attestation APIs**
   - Create attestation after verification
   - Retrieve attestation details
   - Verify attestation (for third-parties)
   - Revoke attestation
   - Generate QR codes

4. **Attestation Management UI**
   - View attestations
   - Share attestations
   - QR code display
   - Revocation controls

---

## Technical Prerequisites

### 1. Solana Environment Setup

- [ ] **Solana CLI Installed**
  ```bash
  sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
  solana --version
  ```

- [ ] **Solana Keypair Generated**
  ```bash
  # Generate issuer keypair
  solana-keygen new --outfile ~/verifyonce-issuer-keypair.json

  # Get public key
  solana-keygen pubkey ~/verifyonce-issuer-keypair.json
  ```

- [ ] **Devnet SOL Airdrop**
  ```bash
  # Configure for devnet
  solana config set --url https://api.devnet.solana.com

  # Get public key
  solana address

  # Airdrop SOL for transaction fees
  solana airdrop 2
  ```

- [ ] **Environment Variables Configured**
  ```bash
  # Add to .env.local:
  NEXT_PUBLIC_SOLANA_NETWORK=devnet
  NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
  SOLANA_PRIVATE_KEY=<base58_private_key>
  ```

**Estimated Time**: 30 minutes

---

### 2. Dependencies Installation

- [ ] **Install Solana Web3.js**
  ```bash
  npm install @solana/web3.js
  ```

- [ ] **Install Base58 Encoding**
  ```bash
  npm install bs58
  ```

- [ ] **Install QR Code Generator**
  ```bash
  npm install qrcode @types/qrcode
  ```
  **Note**: Already installed (checked package.json)

- [ ] **Install Date Utilities** (if not already)
  ```bash
  npm install date-fns
  ```

**Estimated Time**: 5 minutes

---

### 3. Solana Attestation Service (SAS) Setup

**Note**: SAS may be a custom program we need to deploy, or use existing attestation protocol.

Research required:
- [ ] **Identify SAS Program**
  - Is there an existing Solana attestation protocol?
  - Or do we need to build custom program?
  - Options: Civic Pass, Hapi Protocol, custom program

- [ ] **Program Deployment** (if building custom)
  ```bash
  # Build Solana program (Rust)
  cd solana-program
  cargo build-bpf

  # Deploy to devnet
  solana program deploy ./target/deploy/verifyonce_attestation.so
  ```

- [ ] **Get Program ID**
  - Note program ID for environment variables
  - Add to `.env.local`:
  ```bash
  SAS_PROGRAM_ID=<deployed_program_id>
  SAS_ISSUER_DID=did:solana:<issuer_pubkey>
  ```

**Estimated Time**: 8-10 hours (if building custom program)
**OR**: 2-3 hours (if using existing protocol)

**Decision Needed**: Build custom vs. use existing protocol

---

## Phase 4 Implementation Checklist

### Week 8: Solana Integration & Attestation Creation

#### Task 9.1: Solana Client Setup

- [ ] Create `lib/solana/client.ts`
  - Connection management
  - Keypair loading
  - Transaction signing
  - Balance checking

- [ ] Create `lib/solana/constants.ts`
  - Network configuration
  - Program IDs
  - RPC endpoints

- [ ] Test Solana connection
  ```typescript
  const client = new SolanaClient();
  const balance = await client.getBalance();
  console.log('Issuer balance:', balance, 'SOL');
  ```

**Deliverables**:
- Solana RPC connection
- Issuer keypair management
- Transaction signing capabilities

**Estimated Time**: 3-4 hours

---

#### Task 9.2: Attestation Service

- [ ] Create `lib/services/attestation.service.ts`
  - `createAttestation(verificationId)` - Generate attestation after verification
  - `getAttestation(attestationId)` - Retrieve attestation details
  - `revokeAttestation(attestationId)` - Revoke attestation
  - `verifyAttestation(attestationHash)` - Verify attestation is valid

- [ ] Define Attestation Schema
  ```typescript
  interface OnChainAttestation {
    attestation_id: string;
    attestation_hash: string;  // SHA-256 hash (NO PII)
    signature: string;
    verification_level: 'basic' | 'enhanced' | 'institutional';
    jurisdiction: string;      // ISO 3166-1 alpha-2
    issued_at: number;         // Unix timestamp
    expires_at: number;        // Unix timestamp
    status: 'active' | 'revoked' | 'expired';
    holder_wallet: string;     // Solana wallet address
    issuer_did: string;        // "did:solana:verifyonce"
    schema_version: string;    // "1.0.0"
  }
  ```

- [ ] Implement Privacy-Preserving Hash
  ```typescript
  // Hash verification data (no PII on-chain)
  const hashData = {
    attestation_id: uuid(),
    verification_level: 'enhanced',
    jurisdiction: 'US',
    issued_at: Date.now(),
    expires_at: Date.now() + (2 * 365 * 24 * 60 * 60 * 1000), // 2 years
    holder_wallet: userWalletAddress
  };

  const attestationHash = sha256(JSON.stringify(hashData));
  ```

- [ ] Integrate with KYCService
  ```typescript
  // In kyc.service.ts after verification approved:
  if (result.success && result.status === 'APPROVED') {
    await this.generateAttestation(userId, verificationId, result);
  }
  ```

**Deliverables**:
- On-chain attestation creation
- Attestation hash generation (GDPR-compliant)
- Database linkage (on-chain ↔ off-chain)
- Signature generation

**Estimated Time**: 6-8 hours

---

### Week 9: Attestation API & QR Code Generation

#### Task 10.1: Attestation Verification API

- [ ] Create `app/api/attestations/route.ts`
  - `GET /api/attestations` - List user attestations
  ```typescript
  export const GET = withAuth(async (request, { userId }) => {
    const attestations = await attestationRepository.findByUserId(userId);
    return createSuccessResponse({ attestations });
  });
  ```

- [ ] Create `app/api/attestations/[id]/route.ts`
  - `GET /api/attestations/[id]` - Get attestation details
  ```typescript
  export const GET = withAuth(async (request, { userId, params }) => {
    const attestation = await attestationRepository.findById(params.id);
    // Verify user owns this attestation
    if (attestation.userId !== userId) {
      return createErrorResponse('Unauthorized', 403);
    }
    return createSuccessResponse({ attestation });
  });
  ```

- [ ] Create `app/api/attestations/[id]/revoke/route.ts`
  - `POST /api/attestations/[id]/revoke` - Revoke attestation
  ```typescript
  export const POST = withAuth(async (request, { userId, params }) => {
    await attestationService.revokeAttestation(params.id, userId);
    return createSuccessResponse({ message: 'Attestation revoked' });
  });
  ```

- [ ] Create `app/api/attestations/[id]/qr-code/route.ts`
  - `GET /api/attestations/[id]/qr-code` - Generate QR code
  ```typescript
  export const GET = withAuth(async (request, { params }) => {
    const qrCode = await QRCode.toDataURL(attestation.attestationHash);
    return new Response(qrCode, {
      headers: { 'Content-Type': 'image/png' }
    });
  });
  ```

- [ ] Create `app/api/attestations/verify/route.ts`
  - `POST /api/attestations/verify` - Third-party verification
  ```typescript
  export async function POST(request: NextRequest) {
    const { attestationHash } = await request.json();
    const isValid = await attestationService.verifyAttestation(attestationHash);
    return createSuccessResponse({ valid: isValid });
  }
  ```

**Deliverables**:
- Attestation CRUD APIs
- Third-party verification endpoint
- QR code generation
- Revocation handling

**Estimated Time**: 4-6 hours

---

#### Task 10.2: QR Code Integration

- [ ] Install QR Code Library (already done ✅)

- [ ] Create `lib/utils/qr-code.ts`
  ```typescript
  export async function generateAttestationQR(attestation: Attestation): Promise<string> {
    const qrData = {
      attestation_id: attestation.attestationId,
      attestation_hash: attestation.attestationHash,
      verification_level: attestation.verificationLevel,
      issued_at: attestation.issuedAt,
      expires_at: attestation.expiresAt,
      verify_url: `${process.env.NEXT_PUBLIC_APP_URL}/verify/${attestation.attestationHash}`
    };

    return await QRCode.toDataURL(JSON.stringify(qrData));
  }
  ```

- [ ] Create QR Code Display Component
  - `components/attestations/AttestationQRCode.tsx`
  - Show QR code for sharing
  - Download button
  - Share options

**Deliverables**:
- QR code generation utility
- QR code display component
- Share functionality

**Estimated Time**: 2-3 hours

---

### Week 10: Attestation Sharing & UI

#### Task 11.1: Attestation Dashboard

- [ ] Create `app/attestations/page.tsx`
  - List all user attestations
  - Filter by status (active, revoked, expired)
  - Sort by date
  - Quick actions (view, share, revoke)

- [ ] Create `app/attestations/[id]/page.tsx`
  - Attestation details view
  - QR code display
  - Share options
  - Revoke button
  - Transaction link (Solscan)
  - Expiration countdown

- [ ] Create `components/attestations/AttestationCard.tsx`
  - Card component for list view
  - Shows level, status, expiration
  - Quick actions

- [ ] Create `components/attestations/AttestationDetails.tsx`
  - Detailed view component
  - All attestation data
  - Transaction signature
  - Blockchain link

**Deliverables**:
- Complete attestation management UI
- Responsive design
- Mobile-friendly

**Estimated Time**: 6-8 hours

---

#### Task 11.2: Sharing & Permissions

- [ ] Create `app/api/attestations/[id]/share/route.ts`
  - Generate shareable link
  - Set expiration
  - Track views

- [ ] Create `components/attestations/ShareModal.tsx`
  - Share options (link, QR, email)
  - Expiration settings
  - View counter

- [ ] Create verification page for third-parties
  - `app/verify/[hash]/page.tsx`
  - Public page to verify attestation
  - Shows verification level, jurisdiction
  - Does NOT show PII
  - Shows validity status

**Deliverables**:
- Attestation sharing system
- Third-party verification UI
- Privacy-preserving disclosure

**Estimated Time**: 4-6 hours

---

## Testing Checklist

### Unit Tests
- [ ] Solana client connection
- [ ] Attestation hash generation
- [ ] Signature verification
- [ ] QR code generation
- [ ] Expiration logic

### Integration Tests
- [ ] Create attestation after verification
- [ ] Retrieve attestation from blockchain
- [ ] Revoke attestation (update on-chain status)
- [ ] Third-party verification
- [ ] QR code scanning

### E2E Tests
- [ ] Complete verification → attestation flow
- [ ] Share attestation via QR code
- [ ] Third-party scans QR and verifies
- [ ] Revoke attestation
- [ ] Attestation expiration handling

**Estimated Time**: 8-10 hours

---

## Phase 4 Timeline

| Week | Task | Hours | Cumulative |
|------|------|-------|------------|
| **Week 8** | Solana Client Setup | 3-4 | 3-4 |
| **Week 8** | Attestation Service | 6-8 | 9-12 |
| **Week 9** | Attestation APIs | 4-6 | 13-18 |
| **Week 9** | QR Code Integration | 2-3 | 15-21 |
| **Week 10** | Attestation Dashboard | 6-8 | 21-29 |
| **Week 10** | Sharing & Permissions | 4-6 | 25-35 |
| **Testing** | All Tests | 8-10 | 33-45 |

**Total Estimated Time**: 33-45 hours (4-6 days)

---

## Success Criteria

Phase 4 is complete when:

- [ ] Attestations created on Solana after successful verification
- [ ] Attestations retrievable from blockchain
- [ ] QR codes generated and scannable
- [ ] Third-parties can verify attestations
- [ ] Attestations can be revoked
- [ ] UI shows all attestations
- [ ] Sharing works (QR code + link)
- [ ] No PII on blockchain (GDPR compliant)
- [ ] All tests passing
- [ ] Documentation complete

---

## Dependencies & Blockers

### Blockers (Must Complete Before Starting):
1. ✅ Phase 3 complete (DONE - with divergence)
2. ⏳ **Stripe credentials obtained** (20 min)
3. ⏳ **First verification tested** (2-3 hours)

### Dependencies (Can Work in Parallel):
- Solana keypair generation (30 min)
- Devnet SOL airdrop (5 min)
- Dependencies installation (5 min)
- SAS program decision (research required)

### Risk Items:
- **SAS program availability** - May need to build custom (8-10 hours extra)
- **Solana network congestion** - Devnet can be slow sometimes
- **Transaction fees** - Need to monitor SOL balance

---

## Resource Requirements

### Technical:
- Solana RPC access (devnet free)
- SOL for transaction fees (~0.001 SOL per attestation)
- Storage for attestation records (database)

### Knowledge:
- Solana Web3.js basics
- Blockchain concepts (transactions, signatures)
- DID (Decentralized Identifiers) standards (nice-to-have)

### Tools:
- Solana CLI
- Solscan (blockchain explorer)
- Phantom wallet (for testing)

---

## Documentation Requirements

### Technical Docs:
- [ ] Attestation schema documentation
- [ ] API reference for attestation endpoints
- [ ] Solana integration guide
- [ ] QR code format specification

### User Docs:
- [ ] How to view attestations
- [ ] How to share attestations
- [ ] How to revoke attestations
- [ ] Third-party verification guide

### Developer Docs:
- [ ] Integration guide for consuming applications
- [ ] Attestation verification examples
- [ ] Security best practices

---

## Phase 4 Completion Criteria

✅ Phase 4 is ready to start when:
- [x] Phase 3 complete and documented
- [x] Divergence from plan accepted
- [ ] Stripe credentials obtained
- [ ] First verification completed successfully

✅ Phase 4 is complete when:
- [ ] All features implemented
- [ ] All tests passing
- [ ] Documentation complete
- [ ] First attestation created on devnet
- [ ] QR code works end-to-end
- [ ] Third-party verification tested

---

**Current Status**: ⏳ **READY TO START** (after Stripe testing)
**Next Action**: Obtain Stripe API credentials and complete Phase 3 testing
**Estimated Start**: After Phase 3 testing complete (~1 day)
**Estimated Completion**: 4-6 days after start

---

**Last Updated**: October 27, 2025
**Status**: Waiting for Phase 3 testing
**Owner**: Development Team
