# Civic Integration Setup Guide

## Quick Start: Setting Up Civic for VerifyOnce

This guide will walk you through setting up Civic KYC integration for VerifyOnce.

---

## 1. Create Civic Account

### Sign Up:
1. Go to [https://civic.com/developers](https://civic.com/developers)
2. Click "Get Started" or "Sign Up"
3. Create an account with your email
4. Verify your email address

### Create a Project:
1. Log in to Civic Dashboard
2. Click "Create New Project"
3. Name: "VerifyOnce"
4. Description: "Universal identity verification platform"
5. Select "Identity Verification" as use case
6. Click "Create Project"

---

## 2. Get API Credentials

### API Keys:
1. In your Civic project dashboard, navigate to **Settings** → **API Keys**
2. Click "Generate API Key"
3. **Save these credentials immediately** (you won't see them again):
   ```
   API Key: pub_xxxxxxxxxxxxxxxxxxxx
   Secret Key: sec_xxxxxxxxxxxxxxxxxxxx
   ```
4. Store in a secure password manager

### Webhook Secret:
1. Go to **Settings** → **Webhooks**
2. Click "Generate Webhook Secret"
3. Save the secret:
   ```
   Webhook Secret: whsec_xxxxxxxxxxxxxxxxxxxx
   ```

---

## 3. Configure Environment Variables

### Update `.env.local`:
```bash
# Civic KYC Provider
CIVIC_API_KEY=pub_your_api_key_here
CIVIC_SECRET_KEY=sec_your_secret_key_here
CIVIC_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Optional: Specify Civic as default provider
DEFAULT_KYC_PROVIDER=civic
```

**Important**: Never commit `.env.local` to git. It's already in `.gitignore`.

---

## 4. Set Up Webhook (Production Only)

### For Local Development:
Use **ngrok** to create a public URL for testing webhooks locally:

```bash
# Install ngrok
npm install -g ngrok

# Start your Next.js dev server
npm run dev

# In another terminal, start ngrok
ngrok http 3000

# You'll see output like:
# Forwarding: https://abc123.ngrok.io -> http://localhost:3000
```

### Configure Webhook in Civic:
1. Go to Civic Dashboard → **Settings** → **Webhooks**
2. Click "Add Webhook Endpoint"
3. Enter your webhook URL:
   - **Local**: `https://abc123.ngrok.io/api/webhooks/civic`
   - **Production**: `https://yourdomain.com/api/webhooks/civic`
4. Select events to subscribe to:
   - ✅ `verification.completed`
   - ✅ `verification.failed`
   - ✅ `verification.rejected`
5. Click "Save"

### Test Webhook:
```bash
# Health check endpoint (should return OK)
curl https://your-url.com/api/webhooks/civic

# Expected response:
{
  "status": "ok",
  "webhook": "civic",
  "ready": true
}
```

---

## 5. Testing the Integration

### A. Test Document Upload

```bash
# Start dev server
npm run dev

# Navigate to:
http://localhost:3000/verification/start

# Upload a test document:
1. Select "Basic" tier
2. Click "Continue"
3. Upload a government ID (any image for testing)
4. Upload should succeed and return document ID
```

### B. Test Verification Start

```bash
# After uploading documents, click "Submit for Verification"

# Check server logs for:
✅ Civic verification started for user_xxx
✅ Verification ID: verif_yyy
```

### C. Monitor Civic Dashboard

1. Go to Civic Dashboard → **Verifications**
2. You should see your test verification appear
3. Check status updates in real-time

### D. Test Webhook Locally

```bash
# Civic will send webhooks to your ngrok URL
# Monitor terminal for incoming webhooks:

Received Civic webhook: {
  event: 'verification.completed',
  verificationId: 'civic_verif_123'
}

✅ Civic verification completed for user_xxx
```

---

## 6. Civic API Reference (for Development)

### Base URL:
```
Staging: https://api.staging.civic.com/partner
Production: https://api.civic.com/partner
```

### Common Endpoints:

**Start Verification:**
```http
POST /verify
Authorization: Bearer {API_KEY}
X-Civic-Timestamp: {timestamp}
X-Civic-Signature: {signature}

{
  "userId": "user_123",
  "verificationId": "verif_456",
  "level": "enhanced",
  "documents": [...]
}
```

**Check Status:**
```http
GET /verify/{verification_id}/status
Authorization: Bearer {API_KEY}
```

**Cancel Verification:**
```http
POST /verify/{verification_id}/cancel
Authorization: Bearer {API_KEY}
```

---

## 7. Cost Structure & Pricing

### Civic Pricing (Estimated - Negotiate with your account manager):

| Verification Level | Estimated Cost | Your Price | Margin |
|-------------------|----------------|------------|--------|
| Basic             | $1.50-$2.00    | $5         | 60-70% |
| Enhanced          | $4.00-$5.00    | $15        | 67-73% |
| Institutional     | $10.00-$15.00  | $50        | 70-80% |

### Volume Discounts:
Negotiate better rates at these milestones:
- **1,000 verifications**: Ask for 10% discount
- **5,000 verifications**: Ask for 20% discount
- **10,000+ verifications**: Ask for 30% discount

### Billing:
- Civic bills monthly in arrears
- You'll receive an invoice with usage breakdown
- Track actual costs in logs: `💰 Verification Cost Tracking`

---

## 8. Development vs Production

### Development/Staging:
```bash
# Use Civic staging environment
CIVIC_API_BASE_URL=https://api.staging.civic.com/partner
CIVIC_API_KEY=pub_test_xxxx
CIVIC_SECRET_KEY=sec_test_xxxx

# Features:
- Fake document processing (instant results)
- Test webhook events
- No charges
- Faster processing times
```

### Production:
```bash
# Use Civic production environment
CIVIC_API_BASE_URL=https://api.civic.com/partner
CIVIC_API_KEY=pub_live_xxxx
CIVIC_SECRET_KEY=sec_live_xxxx

# Features:
- Real document verification
- Real biometric matching
- Actual AML screening
- Charges apply
- 15-30 minute processing time
```

---

## 9. Monitoring & Debugging

### Server Logs:
Monitor your Next.js console for these logs:

```bash
# Successful verification start:
✅ Civic KYC Provider initialized
✅ Civic verification started for user_abc123

# Webhook received:
Received Civic webhook: { event: 'verification.completed' }
✅ Civic verification completed for user_abc123

# Cost tracking:
💰 Verification Cost Tracking: {
  verificationId: 'verif_xyz',
  provider: 'civic',
  cost: 1.75,
  revenue: 5,
  margin: 3.25,
  marginPercentage: '65.00%'
}
```

### Civic Dashboard:
Monitor in real-time:
- Verification queue
- Success/failure rates
- Average processing time
- Monthly usage
- Billing estimates

### Error Handling:
Common errors and solutions:

**Invalid API Key:**
```
Error: Civic API error: Invalid API key
Solution: Double-check CIVIC_API_KEY in .env.local
```

**Webhook Signature Failed:**
```
Error: Invalid Civic webhook signature
Solution: Check CIVIC_WEBHOOK_SECRET matches dashboard
```

**Document Too Large:**
```
Error: File too large. Maximum size: 10 MB
Solution: Our compression should prevent this, but check file size
```

---

## 10. Go-Live Checklist

Before launching to production:

### Civic Setup:
- [ ] Production account created
- [ ] Production API keys obtained
- [ ] Production webhook configured
- [ ] Pricing confirmed with account manager
- [ ] Billing details set up

### Environment:
- [ ] Production environment variables set
- [ ] Webhook URL points to production domain
- [ ] SSL/TLS certificate valid
- [ ] Database migrations run

### Testing:
- [ ] End-to-end verification tested
- [ ] Webhook callbacks received successfully
- [ ] Document upload works
- [ ] Status updates correctly
- [ ] Attestation generated on success
- [ ] Error handling works

### Monitoring:
- [ ] Sentry error tracking enabled
- [ ] Server logs configured
- [ ] Cost tracking dashboard ready
- [ ] Civic dashboard bookmarked

### Compliance:
- [ ] Privacy policy updated
- [ ] Terms of service updated
- [ ] GDPR compliance verified
- [ ] Data retention policies configured

---

## 11. Support & Resources

### Civic Support:
- **Email**: developers@civic.com
- **Documentation**: https://docs.civic.com
- **Status Page**: https://status.civic.com
- **Slack**: Join Civic Developers Slack

### VerifyOnce Implementation:
- **KYC Service**: `lib/services/kyc/kyc.service.ts`
- **Civic Provider**: `lib/services/kyc/civic.provider.ts`
- **Webhook Handler**: `app/api/webhooks/civic/route.ts`

### Testing Tips:
1. Use staging environment for development
2. Test with various document types
3. Test rejection scenarios
4. Monitor webhook logs closely
5. Track actual costs vs. estimates

---

## 12. Quick Reference: Environment Variables

```bash
# Copy this to .env.local and fill in your values

# === Civic KYC Provider ===
CIVIC_API_KEY=pub_
CIVIC_SECRET_KEY=sec_
CIVIC_WEBHOOK_SECRET=whsec_

# === Optional ===
DEFAULT_KYC_PROVIDER=civic
CIVIC_API_BASE_URL=https://api.staging.civic.com/partner  # or production

# === Database ===
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...

# === Privy Auth ===
NEXT_PUBLIC_PRIVY_APP_ID=
PRIVY_APP_SECRET=

# === Encryption ===
ENCRYPTION_KEY=  # Generate with: openssl rand -base64 32
```

---

**Status**: Ready to integrate once credentials obtained
**Estimated Setup Time**: 30 minutes
**First Verification**: 2-3 hours (including testing)
