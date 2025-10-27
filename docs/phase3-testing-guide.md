# Phase 3 Testing Guide - Complete Verification Flow

## Overview

This guide covers end-to-end testing of Phase 3 implementation, including document upload, biometric consent, verification workflow, and Stripe Identity integration.

---

## Prerequisites

### 1. Environment Setup

Ensure all required environment variables are configured in `.env.local`:

```bash
# Privy Authentication
NEXT_PUBLIC_PRIVY_APP_ID=your_privy_app_id
PRIVY_APP_SECRET=your_privy_app_secret

# Database
DATABASE_URL=your_database_url

# Stripe Identity (REQUIRED FOR TESTING)
STRIPE_SECRET_KEY=sk_test_51...
STRIPE_WEBHOOK_SECRET=whsec_...
DEFAULT_KYC_PROVIDER=stripe

# Document Encryption
ENCRYPTION_KEY=your_base64_encryption_key

# Solana (for attestations - optional for Phase 3)
NEXT_PUBLIC_SOLANA_NETWORK=devnet
SOLANA_PRIVATE_KEY=your_private_key
```

### 2. Database Initialization

```bash
# Generate Prisma Client
npx prisma generate

# Sync database schema
npx prisma db push

# Verify database connection
npx prisma studio
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start Development Server

```bash
npm run dev
```

Server should start at: `http://localhost:3000`

---

## Test Plan

### Phase 3 Features to Test

- ✅ Database initialization
- ✅ Document upload with encryption
- ✅ Biometric consent flow (GDPR/BIPA compliant)
- ✅ Verification wizard (3 steps)
- ✅ Stripe Identity integration
- ✅ Webhook handling
- ✅ Status tracking
- ✅ Cost tracking

---

## Testing Scenarios

### Scenario 1: Basic Verification (No Biometric Consent)

**Purpose**: Test the simplest verification flow without biometric data.

**Steps**:

1. **Navigate to verification page**:
   - Go to `http://localhost:3000`
   - Log in with Privy (email, social, or wallet)
   - Navigate to `/verification/start`

2. **Select Basic Tier**:
   - Click on "Basic Verification" ($5)
   - Click "Continue"
   - ✅ Should proceed directly to document upload (no biometric consent modal)

3. **Upload Government ID**:
   - Click "Upload Document" or drag-and-drop
   - Select any image file (JPEG, PNG, PDF)
   - Wait for upload to complete
   - ✅ Green checkmark should appear
   - ✅ Check browser console for: `Document uploaded successfully`

4. **Review and Submit**:
   - Click "Review & Submit"
   - Verify details are correct
   - Click "Submit for Verification"
   - ✅ Should redirect to status page: `/verification/{id}/status`

5. **Monitor Status**:
   - Status page should auto-refresh every 10 seconds
   - Check server logs for Stripe API calls
   - ✅ Initial status: PENDING
   - ✅ Should update to: PROCESSING → APPROVED/REJECTED

**Expected Results**:
- ✅ Document encrypted and stored in database
- ✅ Verification record created
- ✅ Stripe verification session created (check logs)
- ✅ Status updates correctly
- ✅ No biometric consent required

---

### Scenario 2: Enhanced Verification (With Biometric Consent)

**Purpose**: Test biometric consent flow for Enhanced tier.

**Steps**:

1. **Navigate to verification page**:
   - Go to `/verification/start`

2. **Select Enhanced Tier**:
   - Click on "Enhanced Verification" ($15)
   - Click "Continue"
   - ✅ **Biometric Consent Modal should appear**

3. **Review Biometric Consent**:
   - Read the consent disclosure
   - Verify it includes:
     - ✅ What biometric data is collected
     - ✅ How it will be used
     - ✅ User rights (deletion, withdrawal)
     - ✅ 90-day retention period
     - ✅ Illinois BIPA compliance notice
     - ✅ GDPR Article 9 compliance

4. **Test Consent Decline**:
   - Click "Decline"
   - ✅ Should return to tier selection
   - ✅ Error message should appear: "Biometric consent is required..."

5. **Test Consent Accept**:
   - Select Enhanced tier again
   - Check both consent checkboxes:
     - ✅ "I have read and understand..."
     - ✅ "I explicitly consent..."
   - Click "I Consent - Continue"
   - ✅ Should proceed to document upload
   - ✅ Check server logs for consent record creation

6. **Upload Documents**:
   - Upload Government ID ✅
   - Upload Selfie Photo ✅
   - Upload Proof of Address (utility bill/bank statement) ✅
   - ✅ All three documents should show green checkmarks

7. **Review and Submit**:
   - Click "Review & Submit"
   - Verify all 3 documents are listed
   - Click "Submit for Verification"
   - ✅ Should redirect to status page

8. **Monitor Status**:
   - Watch status updates
   - ✅ Should process with biometric verification
   - ✅ Check Stripe Dashboard → Identity → Verifications

**Expected Results**:
- ✅ Biometric consent recorded in database
- ✅ All 3 documents encrypted and stored
- ✅ Stripe verification session includes selfie matching
- ✅ Verification includes biometric match score
- ✅ Status updates correctly

---

### Scenario 3: Institutional Verification

**Purpose**: Test highest tier with full compliance requirements.

**Steps**:

1. **Select Institutional Tier** ($50)
2. **Provide Biometric Consent** (same as Enhanced)
3. **Upload Documents** (same as Enhanced: ID + Selfie + Address)
4. **Submit and Monitor**

**Expected Results**:
- ✅ Same flow as Enhanced
- ✅ Higher cost tracked ($50 vs $15)
- ✅ Margin: 93% (vs 84% for Enhanced)

---

### Scenario 4: Document Upload Testing

**Purpose**: Test various document types, sizes, and formats.

**Test Cases**:

#### Valid Documents:
- ✅ JPEG image (< 10 MB)
- ✅ PNG image (< 10 MB)
- ✅ WebP image
- ✅ HEIC image (iPhone photos)
- ✅ PDF document

#### Invalid Documents (Should Reject):
- ❌ File > 10 MB
- ❌ Unsupported format (.txt, .doc, .zip)
- ❌ Corrupted files
- ❌ Empty files

#### Encryption Verification:
```bash
# Check database - encryptedData should be populated
npx prisma studio

# Navigate to: documents table
# Verify:
- encryptedData: (should be hex string)
- encryptionKeyEncrypted: (should be format: wrapped:iv:tag)
- encryptionIv: (should be hex string)
- encryptionTag: (should be hex string)
```

**Expected Results**:
- ✅ Valid files upload successfully
- ✅ Invalid files rejected with clear error messages
- ✅ All documents encrypted with AES-256-GCM
- ✅ Encryption keys wrapped with master key

---

### Scenario 5: Stripe Identity Integration

**Purpose**: Test end-to-end Stripe Identity verification flow.

**Prerequisites**:
- Stripe account created
- Identity product activated
- Test mode API keys configured
- Webhook endpoint configured

**Steps**:

1. **Start Verification**:
   - Complete document upload and submit
   - Check server logs for:
     ```
     ✅ Stripe Identity Provider initialized
     ✅ Stripe verification session created: vs_xxxxx
     ```

2. **Check Stripe Dashboard**:
   - Go to: https://dashboard.stripe.com/test/identity
   - Navigate to: **Identity** → **Verifications**
   - ✅ Your verification session should appear
   - ✅ Status should be "requires_input" or "processing"

3. **Test Webhook Delivery**:
   - In Stripe Dashboard: **Developers** → **Webhooks**
   - Click on your endpoint
   - ✅ Should see webhook deliveries
   - ✅ Check delivery status (200 OK)

4. **Monitor Status Updates**:
   - Return to VerifyOnce status page
   - ✅ Status should update via webhooks
   - ✅ Progress bar should advance
   - ✅ Final status: APPROVED or REJECTED

5. **Check Cost Tracking**:
   - Check server logs for:
     ```
     💰 Verification Cost Tracking: {
       verificationId: 'verif_xyz',
       level: 'ENHANCED',
       provider: 'stripe',
       cost: 1.50,
       revenue: 15,
       margin: 13.50,
       marginPercentage: '90.00%'
     }
     ```

**Expected Results**:
- ✅ Stripe verification session created
- ✅ Webhooks received and processed
- ✅ Status updates propagate correctly
- ✅ Cost tracking logs accurately
- ✅ Final verification result stored

---

### Scenario 6: Webhook Testing (Local Development)

**Purpose**: Test webhook delivery to local development server.

**Setup with ngrok**:

```bash
# Terminal 1: Start Next.js dev server
npm run dev

# Terminal 2: Start ngrok tunnel
ngrok http 3000

# Copy ngrok URL (e.g., https://abc123.ngrok.io)
```

**Configure Stripe Webhook**:

1. Go to: https://dashboard.stripe.com/test/webhooks
2. Click "+ Add endpoint"
3. Enter URL: `https://abc123.ngrok.io/api/webhooks/stripe`
4. Select events:
   - ✅ `identity.verification_session.verified`
   - ✅ `identity.verification_session.requires_input`
   - ✅ `identity.verification_session.canceled`
5. Copy webhook secret to `.env.local`

**Test Webhook**:

```bash
# Test health check
curl https://abc123.ngrok.io/api/webhooks/stripe

# Expected response:
{
  "status": "ok",
  "webhook": "stripe",
  "ready": true
}
```

**Trigger Test Webhook** (Stripe CLI):

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Trigger test event
stripe trigger identity.verification_session.verified
```

**Expected Results**:
- ✅ Webhook received successfully
- ✅ Signature verification passes
- ✅ Verification status updated
- ✅ Attestation generated (if successful)

---

## Verification Checklist

### Database ✅
- [x] Prisma schema up-to-date
- [x] Database migrations applied
- [x] All tables created (users, verifications, documents, consents, etc.)
- [x] Foreign key relationships working

### Document Upload ✅
- [x] File validation (type, size)
- [x] AES-256-GCM encryption
- [x] Key wrapping with master key
- [x] Audit logging
- [x] Error handling

### Biometric Consent ✅
- [x] Modal displays for Enhanced/Institutional
- [x] Clear consent disclosure
- [x] User rights explained
- [x] 90-day retention mentioned
- [x] Illinois BIPA compliance
- [x] GDPR Article 9 compliance
- [x] Consent recorded in database
- [x] Withdrawal mechanism exists

### Verification Wizard ✅
- [x] 3-step flow (tier selection → upload → review)
- [x] Progress indicator
- [x] Back navigation
- [x] Validation before proceeding
- [x] Error handling
- [x] Biometric consent integration

### Stripe Identity Integration ✅
- [x] Provider abstraction layer
- [x] Stripe provider implementation
- [x] Verification session creation
- [x] Webhook handling
- [x] Signature verification
- [x] Status updates
- [x] Cost tracking

### Status Tracking ✅
- [x] Real-time status display
- [x] Progress bar
- [x] Auto-refresh (10 seconds)
- [x] Manual refresh button
- [x] Completion actions
- [x] Error handling

---

## Debugging Tips

### Common Issues

**Issue**: "ENCRYPTION_KEY environment variable not set"
**Solution**: Generate encryption key:
```bash
openssl rand -base64 32
# Copy output to .env.local
```

**Issue**: "Stripe API key invalid"
**Solution**:
- Verify key starts with `sk_test_` or `sk_live_`
- Check key is copied completely
- Ensure no extra spaces

**Issue**: "Webhook signature verification failed"
**Solution**:
- Verify `STRIPE_WEBHOOK_SECRET` matches endpoint
- Check webhook secret is for correct endpoint
- Ensure using ngrok URL if testing locally

**Issue**: "Document upload fails"
**Solution**:
- Check file size < 10 MB
- Verify file type is supported
- Check database connection
- Review server logs for errors

**Issue**: "Biometric consent not showing"
**Solution**:
- Verify you selected Enhanced or Institutional tier
- Check React component imported correctly
- Check browser console for errors

**Issue**: "Status not updating"
**Solution**:
- Verify webhook endpoint configured
- Check Stripe Dashboard → Webhooks for delivery status
- Review server logs for webhook processing
- Ensure verification session was created

---

## Performance Testing

### Load Test Document Upload

```bash
# Install k6 load testing tool
brew install k6

# Create test script: load-test.js
import http from 'k6/http';

export default function() {
  const binFile = open('./test-id.jpg', 'b');
  const data = {
    file: http.file(binFile, 'test-id.jpg'),
    documentType: 'GOVERNMENT_ID',
  };

  http.post('http://localhost:3000/api/documents/upload', data);
}

# Run load test
k6 run --vus 10 --duration 30s load-test.js
```

**Expected Performance**:
- ✅ Upload time: < 2 seconds per document
- ✅ Encryption time: < 100ms
- ✅ API response time: < 500ms
- ✅ No memory leaks

---

## Security Testing

### Verify Encryption

```bash
# Check database - encryptedData should NOT be readable
npx prisma studio

# Navigate to documents table
# Verify:
- encryptedData is gibberish (hex string)
- Encryption key is wrapped (not plaintext)
- No sensitive data visible
```

### Test Authorization

```bash
# Try accessing another user's document
curl http://localhost:3000/api/documents/{document_id}

# Expected: 401 Unauthorized or 403 Forbidden
```

### Test Webhook Signature Verification

```bash
# Send webhook without valid signature
curl -X POST http://localhost:3000/api/webhooks/stripe \
  -H "Content-Type: application/json" \
  -d '{"type": "identity.verification_session.verified"}'

# Expected: 400 Bad Request - Invalid signature
```

---

## Production Readiness Checklist

Before deploying to production:

### Environment
- [ ] Production Stripe keys configured
- [ ] Production webhook endpoint configured
- [ ] Encryption key generated and secured
- [ ] Database migrations applied
- [ ] All environment variables set

### Testing
- [ ] All test scenarios passed
- [ ] Load testing completed
- [ ] Security testing completed
- [ ] Error handling verified
- [ ] Edge cases tested

### Monitoring
- [ ] Error tracking configured (Sentry)
- [ ] Logging configured
- [ ] Webhook monitoring set up
- [ ] Cost tracking verified
- [ ] Alerts configured

### Compliance
- [ ] Privacy policy updated
- [ ] Terms of service updated
- [ ] GDPR compliance verified
- [ ] BIPA compliance verified
- [ ] Data retention policies configured

### Documentation
- [ ] API documentation complete
- [ ] User guides written
- [ ] Admin documentation ready
- [ ] Incident response plan documented

---

## Estimated Testing Time

- **Quick Smoke Test**: 15 minutes
  - Basic verification flow
  - Document upload
  - Status tracking

- **Comprehensive Test**: 2-3 hours
  - All 3 verification tiers
  - Biometric consent
  - Webhook integration
  - Error scenarios
  - Performance testing

- **Full QA Cycle**: 1 day
  - All scenarios
  - Security testing
  - Load testing
  - Edge cases
  - Documentation review

---

## Success Criteria

Phase 3 is complete when:

✅ All test scenarios pass
✅ Biometric consent flow works correctly
✅ Stripe Identity integration functional
✅ Webhooks processed successfully
✅ Documents encrypted and stored
✅ Status tracking updates in real-time
✅ Cost tracking logs accurately
✅ No critical bugs or security issues
✅ Performance meets targets
✅ Documentation complete

---

## Next Steps After Testing

Once Phase 3 testing is complete:

1. **Deploy to Staging**
   - Test with production-like environment
   - Verify webhook delivery over HTTPS
   - Test with real Stripe Identity verifications

2. **User Acceptance Testing**
   - Have stakeholders test full flow
   - Gather feedback on UX
   - Make refinements

3. **Begin Phase 4**: Solana Attestation Service Integration
   - Generate on-chain attestations
   - QR code generation
   - Attestation sharing workflows

4. **Production Launch**
   - Switch to live Stripe keys
   - Monitor first real verifications
   - Track success rates and margins

---

## Support Resources

- **Stripe Identity Docs**: https://stripe.com/docs/identity
- **VerifyOnce Setup Guide**: `docs/stripe-identity-setup-guide.md`
- **Verification Workflow**: `docs/verification-workflow-complete.md`
- **Phase 3 Summary**: `docs/phase3-implementation-summary.md`

---

**Status**: ✅ Phase 3 Implementation Complete - Ready for Testing

**Last Updated**: 2025-10-27
