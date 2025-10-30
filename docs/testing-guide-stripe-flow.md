# Testing Guide: Stripe-Hosted Verification Flow

**Last Updated:** January 2025
**Purpose:** End-to-end testing of Stripe Identity integration

---

## Prerequisites

### Required Tools

1. **Node.js** (v18+)
2. **PostgreSQL** (running locally or remote)
3. **Stripe CLI** (for webhook testing)
4. **Stripe Account** (test mode)

### Installation

```bash
# Install Stripe CLI (macOS)
brew install stripe/stripe-cli/stripe

# Login to Stripe
stripe login

# Verify installation
stripe --version
```

---

## Step 1: Environment Setup

### 1.1 Create .env File

```bash
# Copy example environment file
cp .env.example .env
```

### 1.2 Configure Stripe Test Keys

Get your test keys from: https://dashboard.stripe.com/test/apikeys

```bash
# Edit .env and add:
STRIPE_SECRET_KEY=sk_test_51...  # Your Stripe test secret key
STRIPE_WEBHOOK_SECRET=whsec_...  # Will be generated in Step 2
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 1.3 Configure Other Required Keys

```bash
# Privy (get from https://dashboard.privy.io)
NEXT_PUBLIC_PRIVY_APP_ID=your_privy_app_id
PRIVY_APP_SECRET=your_privy_secret

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/verifyonce

# Solana (for devnet testing)
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
```

---

## Step 2: Setup Stripe Webhooks (Local Testing)

### 2.1 Start Webhook Forwarding

Open a new terminal and run:

```bash
# Forward Stripe webhooks to your local server
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

**Expected output:**
```
> Ready! Your webhook signing secret is whsec_xxxxxxxxxxxxx
> Listening for events...
```

### 2.2 Copy Webhook Secret

Copy the `whsec_...` webhook signing secret and add it to your `.env`:

```bash
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
```

**Important:** Keep this terminal running while testing!

---

## Step 3: Database Setup

### 3.1 Run Migrations

```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev
```

### 3.2 Verify Database Connection

```bash
# Open Prisma Studio to view database
npx prisma studio
```

Visit: http://localhost:5555

---

## Step 4: Start Development Server

```bash
# Start Next.js development server
npm run dev
```

Visit: http://localhost:3000

---

## Step 5: End-to-End Testing

### 5.1 User Registration

1. **Navigate to:** http://localhost:3000
2. **Click:** "Sign In" or "Get Started"
3. **Login with:** Email, Google, or connect wallet
4. **Verify:** User is logged in and redirected to dashboard

### 5.2 Start Verification Flow

1. **Navigate to:** http://localhost:3000/verification/start
2. **Select tier:** Basic, Enhanced, or Institutional
3. **Click:** "Continue to Identity Verification"
4. **Verify:** You're redirected to Stripe's verification page

**Expected URL format:**
```
https://verify.stripe.com/start/vs_xxxxxxxxxxxxxxxxxx
```

### 5.3 Complete Stripe Verification (Test Mode)

**For Testing:** Use Stripe's test documents

**Option 1: Use Test ID Number**
```
Test ID Number: 000000000
```

**Option 2: Upload Test Image**
- Upload any clear ID photo (Stripe accepts test images in test mode)
- For selfie: Use any clear face photo

**Stripe Test Mode Behavior:**
- All documents are accepted automatically
- Verification completes instantly
- No real document validation in test mode

### 5.4 Monitor Webhook Events

**In the Stripe CLI terminal, you should see:**

```
2025-01-15 10:30:00  --> identity.verification_session.verified [evt_xxx]
2025-01-15 10:30:01  <-- [200] POST http://localhost:3000/api/webhooks/stripe
```

**In your dev server terminal, you should see:**

```
Received Stripe webhook
✅ Stripe verification session created: vs_xxx
✅ Verification approved and attestation created: ver_xxx
```

### 5.5 Verify Return to VerifyOnce

After completing verification on Stripe:
1. **You're redirected back** to VerifyOnce
2. **URL:** http://localhost:3000/verification/[id]/status
3. **Status shows:** Processing → Approved
4. **Attestation details** displayed

---

## Step 6: Verify Database Records

### 6.1 Check Verification Record

```bash
# Open Prisma Studio
npx prisma studio
```

**Navigate to:** `Verification` table

**Verify fields:**
- `status`: "APPROVED"
- `provider`: "STRIPE"
- `providerReference`: "vs_xxxxxxxxx" (Stripe session ID)
- `verificationResult`: JSON with Stripe report
- `completedAt`: Timestamp

### 6.2 Check Attestation Record

**Navigate to:** `Attestation` table

**Verify fields:**
- `verificationId`: Matches verification ID
- `attestationHash`: SHA-256 hash
- `transactionSignature`: Solana transaction ID
- `isActive`: true
- `expiresAt`: Future date (1-5 years based on tier)

### 6.3 Check Audit Logs

**Navigate to:** `AuditLog` table

**Verify events:**
- `VERIFICATION_STARTED`
- `VERIFICATION_COMPLETED`
- `ATTESTATION_CREATED`

---

## Step 7: Test Different Scenarios

### 7.1 Test Basic Tier ($5)

```bash
# Expected behavior:
- ID upload only
- No selfie required
- Fast approval (~30 seconds)
- 1-year validity
```

### 7.2 Test Enhanced Tier ($15)

```bash
# Expected behavior:
- ID + Selfie upload
- Face matching
- Liveness detection
- 2-year validity
```

### 7.3 Test Institutional Tier ($50)

```bash
# Expected behavior:
- ID + Selfie + Advanced checks
- Enhanced fraud detection
- 5-year validity
```

### 7.4 Test Duplicate Verification

Try to start a new verification while one is pending:

**Expected behavior:**
- Error message: "You already have an active verification in progress"
- Cannot create duplicate pending verifications

---

## Step 8: Test Webhook Events

### 8.1 Trigger Test Webhook

```bash
# Send test webhook event
stripe trigger identity.verification_session.verified
```

**Expected:**
- Webhook received by local server
- Verification status updated
- Attestation created
- Console logs show success

### 8.2 Test Webhook Signature Verification

**Try invalid signature:**
```bash
# Send request without signature
curl -X POST http://localhost:3000/api/webhooks/stripe \
  -H "Content-Type: application/json" \
  -d '{"type": "identity.verification_session.verified"}'
```

**Expected:**
- 401 Unauthorized
- Error: "Missing signature"

---

## Step 9: Test Error Handling

### 9.1 Test Missing Stripe Keys

```bash
# Remove STRIPE_SECRET_KEY from .env temporarily
# Try to create verification session
```

**Expected:**
- Error message displayed to user
- Server logs show configuration error

### 9.2 Test Network Failure

```bash
# Disconnect from internet
# Try to create verification session
```

**Expected:**
- Error message: "Failed to create verification session"
- User can retry

### 9.3 Test Attestation Creation Failure

```bash
# Stop Solana devnet connection
# Complete verification
```

**Expected:**
- Verification still marked as approved
- Attestation creation logged as failed
- Can retry attestation creation later

---

## Step 10: Verify Solana Attestation

### 10.1 Check Transaction on Solana

**Get transaction signature from:**
- Database: `Attestation.transactionSignature`
- Console logs during verification

**View on Solana Explorer:**
```
https://explorer.solana.com/tx/[SIGNATURE]?cluster=devnet
```

### 10.2 Verify Attestation Data

**Expected on-chain data:**
- Attestation hash (SHA-256)
- Verification level (basic/enhanced/institutional)
- Issued timestamp
- Expiration timestamp
- Status (active)
- Holder wallet address
- NO personal information

---

## Troubleshooting

### Issue: "Stripe webhook signature verification failed"

**Solution:**
1. Check `STRIPE_WEBHOOK_SECRET` matches the one from `stripe listen`
2. Restart dev server after updating `.env`
3. Ensure Stripe CLI is still running

### Issue: "Failed to create Stripe session"

**Solution:**
1. Verify `STRIPE_SECRET_KEY` is correct (starts with `sk_test_`)
2. Check Stripe Identity is enabled in dashboard
3. Check API key permissions

### Issue: "Attestation creation failed"

**Solution:**
1. Check Solana devnet is accessible
2. Verify wallet has sufficient SOL
3. Check `SOLANA_PRIVATE_KEY` is valid
4. Review attestation service logs

### Issue: "User not redirected back"

**Solution:**
1. Check `NEXT_PUBLIC_APP_URL` is correct
2. Verify return_url in Stripe session creation
3. Check for JavaScript errors in browser console

---

## Production Testing Checklist

Before going to production:

- [ ] Test all three verification tiers
- [ ] Test on mobile devices
- [ ] Test webhook delivery in production
- [ ] Verify Stripe production keys work
- [ ] Test error handling
- [ ] Verify attestation creation on mainnet
- [ ] Load test with multiple concurrent users
- [ ] Security audit of webhook endpoint
- [ ] Verify GDPR compliance
- [ ] Test data deletion flow

---

## Performance Benchmarks

**Expected timings:**

| Operation | Target | Actual |
|-----------|--------|--------|
| Session creation | <500ms | ___ |
| Stripe verification | <10min | ___ |
| Webhook processing | <2s | ___ |
| Attestation creation | <5s | ___ |
| Total user flow | <15min | ___ |

---

## Monitoring in Production

### Key Metrics

```typescript
// Track these metrics:
- Verification completion rate (target: >90%)
- Average verification time (target: <10 minutes)
- Webhook delivery success (target: >99%)
- Attestation creation success (target: >95%)
- Error rate by type (target: <1%)
```

### Alerting

Set up alerts for:
- Webhook delivery failures
- Attestation creation failures
- High error rates (>5%)
- Slow response times (>2s)

---

## Next Steps

After successful testing:

1. **Deploy to staging environment**
2. **Test with real Stripe production keys**
3. **Monitor for 24-48 hours**
4. **Deploy to production**
5. **Monitor closely for first week**

---

## Support

**Issues?**
- Check logs in console
- Review Stripe Dashboard events
- Check database records in Prisma Studio
- Review this testing guide

**Questions?**
- Stripe Identity Docs: https://stripe.com/docs/identity
- Solana Devnet Docs: https://docs.solana.com
- VerifyOnce Architecture: `docs/stripe-hosted-implementation.md`

---

**Testing Guide Version:** 1.0
**Last Updated:** January 2025
**Maintained By:** Engineering Team
