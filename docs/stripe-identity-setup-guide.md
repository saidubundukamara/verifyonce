# Stripe Identity Integration Setup Guide

## Quick Start: Setting Up Stripe Identity for VerifyOnce

This guide will walk you through setting up Stripe Identity integration for VerifyOnce's KYC verification system.

---

## 1. Create Stripe Account

### Sign Up:
1. Go to [https://stripe.com](https://stripe.com)
2. Click "Start now" or "Sign up"
3. Create an account with your email
4. Verify your email address
5. Complete basic business information

### Activate Identity:
1. Log in to Stripe Dashboard
2. Navigate to **Products** → **Identity** in the left sidebar
3. Click "Get started with Identity"
4. Review pricing ($1.50 per verification)
5. Click "Activate Identity"

---

## 2. Get API Credentials

### API Keys:
1. In Stripe Dashboard, navigate to **Developers** → **API keys**
2. You'll see two types of keys:
   - **Test mode keys** (for development)
   - **Live mode keys** (for production)

**Test Mode (Development):**
```
Publishable key: pk_test_xxxxxxxxxxxxxxxxxxxx
Secret key: sk_test_xxxxxxxxxxxxxxxxxxxx
```

**Live Mode (Production):**
```
Publishable key: pk_live_xxxxxxxxxxxxxxxxxxxx
Secret key: sk_live_xxxxxxxxxxxxxxxxxxxx
```

3. Click "Reveal test key" or "Reveal live key" to see the secret key
4. **Save these immediately** - you can always reveal them again if needed
5. Store in a secure password manager

### Webhook Secret:
1. Go to **Developers** → **Webhooks**
2. Click "+ Add endpoint"
3. Enter your endpoint URL:
   - **Local (with ngrok)**: `https://abc123.ngrok.io/api/webhooks/stripe`
   - **Production**: `https://yourdomain.com/api/webhooks/stripe`
4. Select events to listen for:
   - ✅ `identity.verification_session.verified`
   - ✅ `identity.verification_session.requires_input`
   - ✅ `identity.verification_session.canceled`
5. Click "Add endpoint"
6. Click to reveal the "Signing secret":
   ```
   Webhook Secret: whsec_xxxxxxxxxxxxxxxxxxxx
   ```
7. Save this secret

---

## 3. Configure Environment Variables

### Update `.env.local`:
```bash
# Stripe Identity Provider
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Default KYC Provider
DEFAULT_KYC_PROVIDER=stripe

# Document Encryption (generate with: openssl rand -base64 32)
ENCRYPTION_KEY=your_base64_encryption_key_here
```

**Important**: Never commit `.env.local` to git. It's already in `.gitignore`.

### Generate Encryption Key:
```bash
# On macOS/Linux:
openssl rand -base64 32

# Example output:
# dGhpc2lzYXJhbmRvbWtleWZvcmVuY3J5cHRpb24=
```

Copy the output to `ENCRYPTION_KEY` in `.env.local`.

---

## 4. Set Up Webhook (Production Only)

### For Local Development:
Use **ngrok** to create a public URL for testing webhooks locally:

```bash
# Install ngrok (if not already installed)
npm install -g ngrok

# Start your Next.js dev server
npm run dev

# In another terminal, start ngrok
ngrok http 3000

# You'll see output like:
# Forwarding: https://abc123.ngrok.io -> http://localhost:3000
```

### Configure Webhook in Stripe:
1. Go to Stripe Dashboard → **Developers** → **Webhooks**
2. Click "+ Add endpoint"
3. Enter your webhook URL:
   - **Local**: `https://abc123.ngrok.io/api/webhooks/stripe`
   - **Production**: `https://yourdomain.com/api/webhooks/stripe`
4. Select API version: **Latest** (or specific version if needed)
5. Select events to subscribe to:
   - ✅ `identity.verification_session.verified`
   - ✅ `identity.verification_session.requires_input`
   - ✅ `identity.verification_session.canceled`
6. Click "Add endpoint"
7. Copy the signing secret (starts with `whsec_`)

### Test Webhook:
```bash
# Health check endpoint (should return OK)
curl https://your-url.com/api/webhooks/stripe

# Expected response:
{
  "status": "ok",
  "webhook": "stripe",
  "ready": true
}
```

### Test with Stripe CLI (Optional):
```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login to Stripe
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Trigger a test event
stripe trigger identity.verification_session.verified
```

---

## 5. Testing the Integration

### A. Test Document Upload

```bash
# Start dev server
npm run dev

# Navigate to:
http://localhost:3000/verification/start

# Test upload flow:
1. Select "Basic" tier ($5)
2. Click "Continue"
3. Upload a government ID (any image for testing)
4. Upload should succeed and return document ID
```

### B. Test Verification Start

```bash
# After uploading documents, click "Submit for Verification"

# Check server logs for:
✅ Stripe Identity Provider initialized
✅ Stripe verification session created: vs_xxxxx
```

### C. Monitor Stripe Dashboard

1. Go to Stripe Dashboard → **Identity** → **Verifications**
2. You should see your test verification session appear
3. Check status updates in real-time
4. Click on a session to see details

### D. Complete Test Verification

In **test mode**, you can use Stripe's test verification flow:

1. After creating a verification session, Stripe returns a `client_secret`
2. You would normally redirect users to Stripe's hosted verification page
3. For testing, use Stripe's test cards/documents:
   - Test document that passes: Use any government ID image
   - Test selfie that passes: Use any face photo
4. Stripe will process instantly in test mode

### E. Test Webhook Locally

```bash
# With ngrok running, Stripe will send webhooks to your local server
# Monitor terminal for incoming webhooks:

Received Stripe webhook: {
  type: 'identity.verification_session.verified',
  data: { ... }
}

✅ Stripe verification completed for user_xxx
```

---

## 6. Stripe Identity API Reference

### Base URL:
```
https://api.stripe.com/v1/
```

### Authentication:
All requests use Bearer authentication with your secret key:
```http
Authorization: Bearer sk_test_xxxxxxxxxxxxxxxxxxxx
```

### Common Endpoints:

**Create Verification Session:**
```http
POST /v1/identity/verification_sessions
Authorization: Bearer {SECRET_KEY}
Content-Type: application/x-www-form-urlencoded

type=document
metadata[userId]=user_123
metadata[verificationId]=verif_456
options[document][allowed_types][]=driving_license
options[document][allowed_types][]=passport
options[document][require_matching_selfie]=true
```

**Retrieve Verification Session:**
```http
GET /v1/identity/verification_sessions/{SESSION_ID}
Authorization: Bearer {SECRET_KEY}
```

**Retrieve Verification Report:**
```http
GET /v1/identity/verification_reports/{REPORT_ID}
Authorization: Bearer {SECRET_KEY}
```

**Cancel Verification Session:**
```http
POST /v1/identity/verification_sessions/{SESSION_ID}/cancel
Authorization: Bearer {SECRET_KEY}
```

---

## 7. Cost Structure & Pricing

### Stripe Identity Pricing:

**Flat Rate**: $1.50 per verification (all types)

No hidden fees:
- ✅ No setup fees
- ✅ No monthly minimums
- ✅ No per-document fees
- ✅ Includes document verification
- ✅ Includes selfie verification with liveness detection
- ✅ Includes basic fraud detection

### Your Pricing vs Stripe Cost:

| Verification Level | Your Price | Stripe Cost | Margin     | Margin % |
|-------------------|------------|-------------|------------|----------|
| Basic             | $5         | $1.50       | $3.50      | 70%      |
| Enhanced          | $15        | $1.50       | $13.50     | 90%      |
| Institutional     | $50        | $1.50       | $48.50     | 97%      |

### Estimated Monthly Costs:

**Example Volume (1,000 verifications/month):**
```
Stripe Cost:    1,000 × $1.50 = $1,500
Your Revenue:
  - 500 Basic × $5 = $2,500
  - 300 Enhanced × $15 = $4,500
  - 200 Institutional × $50 = $10,000
  Total Revenue: $17,000

Total Margin:   $17,000 - $1,500 = $15,500 (91%)
```

### Volume Discounts:
Stripe Identity has flat pricing with no volume discounts currently. However:
- Contact Stripe sales at 10,000+ verifications/month
- Enterprise pricing may be available for very high volumes
- Better than competitors even without discounts

### Billing:
- Stripe charges daily for the previous day's usage
- Appears on your standard Stripe invoice
- All Identity charges visible in Dashboard → **Payments** → **Balances**
- Track actual costs in logs: `💰 Verification Cost Tracking`

---

## 8. Development vs Production

### Development/Test Mode:
```bash
# Use Stripe test environment
STRIPE_SECRET_KEY=sk_test_xxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxx

# Features:
- Instant verification results (no real processing)
- Test with any documents/images
- No actual charges
- Full webhook testing
- Use Stripe CLI for local testing
```

**Test Mode Behavior:**
- All verification sessions complete instantly
- All documents are "verified" automatically
- Selfie matching always passes
- Perfect for development and testing

### Production/Live Mode:
```bash
# Use Stripe production environment
STRIPE_SECRET_KEY=sk_live_xxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxx

# Features:
- Real document verification (OCR, tampering detection)
- Real biometric matching with liveness detection
- Real fraud detection
- Charges apply ($1.50 per verification)
- Average processing time: 10-30 seconds
```

**Live Mode Behavior:**
- Machine learning-based document verification
- Liveness detection prevents photo spoofing
- Real fraud signals analyzed
- Typical completion time: <1 minute

---

## 9. Monitoring & Debugging

### Server Logs:
Monitor your Next.js console for these logs:

```bash
# Successful initialization:
✅ Stripe Identity Provider initialized

# Verification session created:
✅ Stripe verification session created: vs_1Abc123

# Webhook received:
Received Stripe webhook: { type: 'identity.verification_session.verified' }
✅ Stripe verification completed for user_abc123

# Cost tracking:
💰 Verification Cost Tracking: {
  verificationId: 'verif_xyz',
  provider: 'stripe',
  cost: 1.50,
  revenue: 5,
  margin: 3.50,
  marginPercentage: '70.00%'
}
```

### Stripe Dashboard:
Monitor in real-time:
- **Identity** → **Verifications**: See all verification sessions
- **Identity** → **Reports**: Detailed verification reports
- **Developers** → **Webhooks**: Webhook delivery status
- **Payments** → **Balances**: Daily Identity charges

### Webhook Monitoring:
1. Go to **Developers** → **Webhooks**
2. Click on your endpoint
3. View recent deliveries with status codes
4. Retry failed webhooks manually
5. View request/response details

### Common Issues:

**Invalid API Key:**
```
Error: Invalid API Key provided
Solution: Check STRIPE_SECRET_KEY starts with sk_test_ or sk_live_
```

**Webhook Signature Failed:**
```
Error: No signatures found matching the expected signature
Solution: Check STRIPE_WEBHOOK_SECRET matches the endpoint's signing secret
```

**Verification Session Not Found:**
```
Error: No such verification session: vs_xxx
Solution: Ensure you're using the same mode (test/live) as when created
```

**Rate Limiting:**
```
Error: Rate limit exceeded
Solution: Stripe has generous limits (100 req/sec). Implement exponential backoff.
```

---

## 10. Go-Live Checklist

Before launching to production:

### Stripe Setup:
- [ ] Production Stripe account created
- [ ] Identity product activated in live mode
- [ ] Live API keys obtained and secured
- [ ] Production webhook configured at your domain
- [ ] Webhook signing secret saved
- [ ] Test transaction completed in live mode
- [ ] Billing details verified

### Environment:
- [ ] Production environment variables set
- [ ] `STRIPE_SECRET_KEY` uses `sk_live_` prefix
- [ ] Webhook URL points to production domain (HTTPS)
- [ ] SSL/TLS certificate valid and current
- [ ] Database migrations run
- [ ] Encryption key generated and secured

### Testing:
- [ ] End-to-end verification tested in live mode
- [ ] Webhook callbacks received successfully
- [ ] Document upload works with real documents
- [ ] Status updates correctly in real-time
- [ ] Attestation generated on success
- [ ] Error handling works (rejected verifications)
- [ ] Cost tracking logs correctly

### Monitoring:
- [ ] Error tracking enabled (Sentry/Datadog)
- [ ] Server logs configured and retained
- [ ] Stripe webhook monitoring set up
- [ ] Cost tracking dashboard ready
- [ ] Alerts configured for failures

### Compliance:
- [ ] Privacy policy updated with Stripe Identity disclosure
- [ ] Terms of service updated
- [ ] GDPR compliance verified
- [ ] Data retention policies configured
- [ ] User consent flows tested

### Security:
- [ ] API keys stored securely (env vars, not code)
- [ ] Webhook signature verification enabled
- [ ] Rate limiting implemented
- [ ] Input validation on all endpoints
- [ ] SQL injection prevention verified
- [ ] XSS protection enabled

---

## 11. Support & Resources

### Stripe Support:
- **Email**: support@stripe.com
- **Documentation**: https://stripe.com/docs/identity
- **API Reference**: https://stripe.com/docs/api/identity
- **Status Page**: https://status.stripe.com
- **Community**: https://stripe.com/community

### Stripe Identity Documentation:
- **Getting Started**: https://stripe.com/docs/identity/how-identity-works
- **Verification Sessions**: https://stripe.com/docs/identity/verification-sessions
- **Webhooks**: https://stripe.com/docs/identity/webhooks
- **Testing**: https://stripe.com/docs/identity/testing

### VerifyOnce Implementation:
- **KYC Service**: `lib/services/kyc/kyc.service.ts`
- **Stripe Provider**: `lib/services/kyc/stripe-identity.provider.ts`
- **Webhook Handler**: `app/api/webhooks/stripe/route.ts`
- **Verification Workflow**: `docs/verification-workflow-complete.md`

### Testing Tips:
1. Use test mode extensively before going live
2. Test with various document types (passport, driver's license, ID)
3. Test rejection scenarios (blurry images, wrong document type)
4. Monitor webhook logs closely during testing
5. Track actual costs vs. estimates in production
6. Use Stripe CLI for local webhook testing

---

## 12. Quick Reference: Environment Variables

```bash
# Copy this to .env.local and fill in your values

# === Stripe Identity KYC Provider ===
STRIPE_SECRET_KEY=sk_test_  # Use sk_live_ for production
STRIPE_WEBHOOK_SECRET=whsec_

# === Optional ===
DEFAULT_KYC_PROVIDER=stripe

# === Database ===
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...

# === Privy Auth ===
NEXT_PUBLIC_PRIVY_APP_ID=
PRIVY_APP_SECRET=

# === Encryption ===
ENCRYPTION_KEY=  # Generate with: openssl rand -base64 32

# === Solana (for attestations) ===
NEXT_PUBLIC_SOLANA_NETWORK=devnet
SOLANA_PRIVATE_KEY=
SAS_PROGRAM_ID=
```

---

## 13. API Flow Diagram

```
User submits documents
        ↓
POST /api/verifications/start
        ↓
KYCService.startVerification()
        ↓
StripeIdentityProvider.verifyIdentity()
        ↓
Create Stripe Verification Session
        ↓
Return session ID (status: PENDING)
        ↓
User completes verification on Stripe's hosted page
        ↓
Stripe processes documents (10-30 seconds)
        ↓
Stripe sends webhook: identity.verification_session.verified
        ↓
POST /api/webhooks/stripe
        ↓
Verify webhook signature
        ↓
KYCService.handleProviderWebhook()
        ↓
Update verification status to APPROVED
        ↓
Generate Solana attestation
        ↓
User sees completion on status page
```

---

## 14. Stripe Identity Capabilities

### Supported Document Types:
- ✅ Driver's license
- ✅ Passport
- ✅ National ID card
- ✅ Residence permit

### Supported Countries:
Stripe Identity supports **100+ countries**, including:
- 🇺🇸 United States
- 🇨🇦 Canada
- 🇬🇧 United Kingdom
- 🇦🇺 Australia
- 🇩🇪 Germany, 🇫🇷 France, 🇮🇹 Italy, 🇪🇸 Spain
- 🇳🇱 Netherlands, 🇸🇪 Sweden, 🇳🇴 Norway, 🇩🇰 Denmark
- And many more...

Full list: https://stripe.com/docs/identity/verification-checks#supported-countries

### Verification Checks:
- ✅ Document authenticity (forgery detection)
- ✅ Document tampering detection
- ✅ OCR data extraction (name, DOB, document number)
- ✅ Selfie verification with liveness detection
- ✅ Face matching (selfie vs ID photo)
- ✅ Fraud signals and risk scoring

### What Stripe Does NOT Provide:
- ❌ AML (Anti-Money Laundering) screening
- ❌ PEP (Politically Exposed Person) checks
- ❌ Sanctions list screening
- ❌ Adverse media searches

**Note**: For full institutional-grade compliance, you may need to add a dedicated AML provider like ComplyAdvantage or Dow Jones Risk & Compliance in the future.

---

**Status**: ✅ **Ready for Integration**

**Estimated Setup Time**: 20 minutes
**First Test Verification**: 10 minutes
**Production Ready**: 1-2 hours (including testing)

---

## 15. Next Steps

1. **Get Stripe Account**:
   - Sign up at https://stripe.com
   - Activate Identity product
   - Get API keys

2. **Configure VerifyOnce**:
   - Copy API keys to `.env.local`
   - Generate encryption key
   - Set up webhook endpoint

3. **Test Integration**:
   - Run verification in test mode
   - Verify webhooks are received
   - Check status updates work
   - Confirm cost tracking logs

4. **Go Live**:
   - Switch to live API keys
   - Update webhook URL to production
   - Complete test transaction
   - Monitor first real verifications

**Questions?** Check the Stripe Identity documentation at https://stripe.com/docs/identity or contact Stripe support.
