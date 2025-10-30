# Quick Start: Testing Stripe Verification Flow

## 🚀 Quick Start (5 minutes)

### 1. Run the Setup Script

```bash
./scripts/test-stripe-flow.sh
```

This script will:
- ✅ Check all prerequisites
- ✅ Install dependencies
- ✅ Setup database
- ✅ Guide you through Stripe CLI setup

### 2. Install Stripe CLI (if needed)

```bash
# macOS
brew install stripe/stripe-cli/stripe

# Login to Stripe
stripe login
```

### 3. Start Webhook Forwarding

**Open Terminal 1:**
```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

**Copy the webhook secret** (starts with `whsec_`) and add to `.env`:
```bash
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
```

### 4. Start Development Server

**Open Terminal 2:**
```bash
npm run dev
```

### 5. Test the Flow

**Open your browser:**
```
http://localhost:3000/verification/start
```

**Steps:**
1. Select a verification tier (Basic, Enhanced, Institutional)
2. Click "Continue to Identity Verification"
3. You'll be redirected to Stripe
4. Upload test documents (any ID/selfie photo works in test mode)
5. Complete verification
6. You'll be redirected back to VerifyOnce
7. Check the status page

### 6. Verify Results

**Watch Terminal 1 (Stripe webhooks):**
```
--> identity.verification_session.verified [evt_xxx]
<-- [200] POST http://localhost:3000/api/webhooks/stripe
```

**Watch Terminal 2 (Dev server):**
```
✅ Verification approved and attestation created
```

**Check database:**
```bash
npx prisma studio
```
Visit: http://localhost:5555

---

## 📊 Test Scenarios

### Scenario 1: Basic Tier ($5)
- Government ID only
- No selfie required
- Fast approval

### Scenario 2: Enhanced Tier ($15)
- Government ID + Selfie
- Face matching
- Liveness detection

### Scenario 3: Institutional Tier ($50)
- All Enhanced features
- Enhanced fraud detection

---

## 🐛 Troubleshooting

### Webhook signature verification fails
- Check `STRIPE_WEBHOOK_SECRET` in `.env`
- Restart dev server after updating `.env`
- Ensure Stripe CLI is still running

### Attestation creation fails
- Check Solana devnet is accessible
- Verify `SOLANA_PRIVATE_KEY` in `.env`
- Check wallet has sufficient SOL

### Can't create verification session
- Verify `STRIPE_SECRET_KEY` starts with `sk_test_`
- Check Stripe Identity is enabled in dashboard
- Ensure API key has correct permissions

---

## 📚 Full Documentation

- **Complete Testing Guide:** `docs/testing-guide-stripe-flow.md`
- **Implementation Details:** `docs/stripe-hosted-implementation.md`
- **Architecture:** `docs/blockchain-data-architecture.md`

---

## ✅ Production Checklist

Before deploying to production:

- [ ] Test all three tiers
- [ ] Test on mobile devices
- [ ] Configure production Stripe keys
- [ ] Setup production webhooks
- [ ] Test on Solana mainnet
- [ ] Load test
- [ ] Security audit
- [ ] Monitor for 24-48 hours

---

**Need Help?** Check `docs/testing-guide-stripe-flow.md` for detailed instructions.
