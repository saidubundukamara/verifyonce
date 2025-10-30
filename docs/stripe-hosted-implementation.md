# Stripe-Hosted Verification Implementation

**Implementation Date:** January 2025
**Status:** ✅ Complete
**Flow Type:** Option A - Stripe-Hosted

---

## Overview

VerifyOnce now uses Stripe's hosted identity verification flow. Users upload documents directly to Stripe's secure infrastructure, and VerifyOnce receives verification results via webhooks to create Solana attestations.

## Architecture

### Data Flow

```
User → VerifyOnce (Tier Selection)
  ↓
Create Stripe Session
  ↓
Redirect to Stripe's Hosted Page
  ↓
User Uploads Documents to Stripe
  ↓
Stripe Processes Verification
  ↓
Webhook to VerifyOnce
  ↓
Create Solana Attestation
  ↓
Redirect User Back to VerifyOnce
```

### Key Components

**1. Session Creation API**
- **Endpoint:** `POST /api/verifications/create-session`
- **Location:** `app/api/verifications/create-session/route.ts`
- **Purpose:** Creates Stripe verification session and returns redirect URL

**2. Webhook Handler**
- **Endpoint:** `POST /api/webhooks/stripe`
- **Location:** `app/api/webhooks/stripe/route.ts`
- **Purpose:** Receives verification completion events from Stripe

**3. Frontend Flow**
- **Page:** `app/verification/start/page.tsx`
- **Purpose:** Simplified tier selection and redirect to Stripe

## Implementation Details

### 1. Creating a Verification Session

```typescript
// POST /api/verifications/create-session
{
  "level": "BASIC" | "ENHANCED" | "INSTITUTIONAL"
}

// Response
{
  "verificationId": "ver_abc123",
  "sessionId": "vs_1234567890",
  "verificationUrl": "https://verify.stripe.com/start/vs_1234567890"
}
```

### 2. Stripe Session Configuration

```typescript
const session = await stripe.identity.verificationSessions.create({
  type: 'document',
  metadata: {
    verifyonce_user_id: userId,
    verifyonce_verification_id: verificationId,
    verification_level: level,
  },
  options: {
    document: {
      allowed_types: ['driving_license', 'passport', 'id_card'],
      require_live_capture: level !== 'BASIC',      // Enhanced/Institutional
      require_matching_selfie: level !== 'BASIC',   // Enhanced/Institutional
    },
  },
  return_url: `${APP_URL}/verification/${verificationId}/status`,
});
```

### 3. Webhook Event Handling

**Events Processed:**
- `identity.verification_session.verified` - Verification successful
- `identity.verification_session.requires_input` - Additional info needed

**Webhook Flow:**
1. Verify Stripe signature (security)
2. Extract verification report from Stripe
3. Update verification status in database
4. Create Solana attestation (if approved)
5. Log audit trail

## Database Schema

### Verification Record

```typescript
{
  id: "ver_abc123",
  userId: "user_xyz789",
  verificationLevel: "ENHANCED",
  status: "APPROVED",
  provider: "STRIPE",
  providerReference: "vs_1234567890",  // Stripe session ID
  verificationResult: {
    documentVerified: true,
    selfieVerified: true,
    faceMatch: true,
    stripeReport: { ... }
  },
  completedAt: "2025-01-15T10:30:00Z"
}
```

## User Experience

### Step 1: Tier Selection
- User selects Basic ($5), Enhanced ($15), or Institutional ($50)
- Clear description of what's included in each tier
- One-click "Continue to Identity Verification" button

### Step 2: Redirect to Stripe
- User is redirected to Stripe's hosted verification page
- Stripe handles all document capture and processing
- Mobile-optimized camera capture
- Real-time validation and feedback

### Step 3: Return to VerifyOnce
- User redirected back after completion
- Webhook processes results in background
- Status page shows verification progress
- Attestation created automatically

## Security & Privacy

### Document Storage
- ✅ **Documents stored on Stripe** (not VerifyOnce)
- ✅ **Encrypted in transit** (TLS 1.3)
- ✅ **Encrypted at rest** (Stripe's infrastructure)
- ✅ **No VerifyOnce access** to raw documents

### Data Retention
- **Stripe:** Retains documents per their compliance schedule
- **VerifyOnce:** Stores only verification results + attestation
- **Blockchain:** Only cryptographic hash (no PII)

### GDPR Compliance
- **Right to Erasure:** Request deletion from both Stripe and VerifyOnce
- **Data Minimization:** Only verification results stored off-chain
- **Privacy by Design:** Hybrid on-chain/off-chain architecture

## Pricing & Economics

| Tier | User Price | Stripe Cost | Margin | Margin % |
|------|------------|-------------|--------|----------|
| Basic | $5 | $1.50 | $3.50 | 70% |
| Enhanced | $15 | $1.50 | $13.50 | 90% |
| Institutional | $50 | $1.50 | $48.50 | 97% |

**Benefits of Stripe-Hosted:**
- ✅ **Lower infrastructure costs** (no document storage)
- ✅ **Reduced GDPR liability** (Stripe is data processor)
- ✅ **Battle-tested UX** (Stripe's proven verification flow)
- ✅ **Faster time-to-market** (less code to maintain)

## Testing

### Test Mode Setup

1. **Get Stripe Test Keys:**
   ```bash
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

2. **Test Verification Flow:**
   - Use Stripe test mode
   - Test document uploads
   - Verify webhook delivery
   - Check attestation creation

3. **Test Documents (Stripe Test Mode):**
   - Use Stripe's test documents
   - Simulate success/failure scenarios
   - Test different verification levels

### Webhook Testing

**Local Development:**
```bash
# Install Stripe CLI
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

**Production:**
- Configure webhook endpoint in Stripe Dashboard
- Add webhook signing secret to environment variables
- Monitor webhook delivery in Stripe Dashboard

## Configuration

### Environment Variables

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Application URL (for return_url)
NEXT_PUBLIC_APP_URL=https://verifyonce.io
```

### Stripe Dashboard Setup

1. Navigate to: https://dashboard.stripe.com/test/settings/identity
2. Enable Identity verification
3. Configure return URL: `https://verifyonce.io/verification/{VERIFICATION_ID}/status`
4. Add webhook endpoint: `https://verifyonce.io/api/webhooks/stripe`
5. Subscribe to events:
   - `identity.verification_session.verified`
   - `identity.verification_session.requires_input`

## Troubleshooting

### Common Issues

**1. Webhook Signature Verification Fails**
- Check `STRIPE_WEBHOOK_SECRET` is correct
- Ensure raw body is passed to Stripe (not JSON parsed)
- Verify webhook endpoint is publicly accessible

**2. User Not Redirected Back**
- Check `return_url` includes correct domain
- Verify `NEXT_PUBLIC_APP_URL` environment variable
- Check Stripe session was created successfully

**3. Attestation Not Created**
- Check Solana RPC endpoint is accessible
- Verify wallet has sufficient SOL for transaction
- Review attestation service logs

### Debugging

```typescript
// Enable detailed logging
console.log('Stripe session created:', session.id);
console.log('Verification result:', result);
console.log('Attestation created:', attestation.transactionSignature);
```

## Monitoring

### Key Metrics to Track

**Business Metrics:**
- Verification completion rate (target: >90%)
- Average verification time (target: <10 minutes)
- Tier distribution (Basic vs Enhanced vs Institutional)
- Revenue per verification

**Technical Metrics:**
- API response time (target: <200ms)
- Webhook delivery success rate (target: >99%)
- Attestation creation success rate (target: >95%)
- Error rate by type

### Alerts

- Webhook delivery failures
- Attestation creation failures
- Stripe API errors
- High error rates

## Future Enhancements

### Phase 1 (Complete)
- ✅ Stripe session creation
- ✅ Webhook processing
- ✅ Attestation generation
- ✅ Basic error handling

### Phase 2 (Planned)
- ⏳ Retry logic for failed attestations
- ⏳ Email notifications for completion
- ⏳ Analytics dashboard
- ⏳ Multi-currency support

### Phase 3 (Future)
- 🔮 Additional document types
- 🔮 Custom verification workflows
- 🔮 White-label solutions
- 🔮 API for third-party integrations

## References

- [Stripe Identity Documentation](https://stripe.com/docs/identity)
- [Stripe Webhook Guide](https://stripe.com/docs/webhooks)
- [Solana Attestation Service](https://docs.solana.com/attestation)
- [VerifyOnce Architecture](./blockchain-data-architecture.md)

---

**Implementation Complete:** ✅ January 2025
**Next Review:** Q2 2025
**Maintained By:** Engineering Team
