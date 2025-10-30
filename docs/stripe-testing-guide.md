# Stripe Identity Testing Guide

This guide walks you through testing the complete Stripe Identity verification flow locally, including webhook setup and redirect handling.

## Prerequisites

Before starting, ensure you have:

1. ✅ Stripe account with Identity enabled
2. ✅ Stripe CLI installed (`brew install stripe`)
3. ✅ `STRIPE_SECRET_KEY` configured in `.env.local`
4. ✅ Development server running (`npm run dev`)

## Setup Instructions

### 1. Configure Environment Variables

Add the following to `.env.local`:

```bash
# Get from https://dashboard.stripe.com/test/apikeys
STRIPE_SECRET_KEY=sk_test_your_key_here

# This will be set up in step 2
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Make sure this matches your dev server URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2. Start Webhook Forwarding

The webhook forwarding is **required** for the complete flow to work. Without it, verification results won't reach your server.

**Terminal 1: Development Server**
```bash
npm run dev
```

**Terminal 2: Stripe CLI Webhook Listener**
```bash
# Login to Stripe CLI (if not already logged in)
stripe login

# Start listening for webhooks
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

You should see output like:
```
Ready! You are using Stripe API Version [2025-09-30.clover].
Your webhook signing secret is whsec_... (^C to quit)
```

**Important**: Copy the webhook signing secret (`whsec_...`) and add it to `.env.local`:

```bash
STRIPE_WEBHOOK_SECRET=whsec_d56351c47b812fbefd4d177f641ee193c1cc6e267932392de76309ca74d1300e
```

Then **restart your development server** to load the new environment variable.

## Testing the Verification Flow

### Step 1: Start Verification

1. Log in to your VerifyOnce app (http://localhost:3000)
2. Navigate to the verification page
3. Select a verification level (BASIC, ENHANCED, or INSTITUTIONAL)
4. Click "Start Verification"

**Expected behavior:**
- Server logs show: `[Stripe Session] Creating verification session`
- You're redirected to `https://verify.stripe.com/...`

### Step 2: Complete Verification on Stripe Testing Page

You'll land on Stripe's testing page (`https://verify.stripe.com/testing`). This is Stripe's test environment where you can simulate verification outcomes.

**Test Document Data:**

Use these test values on the Stripe testing page:

| Field | Test Value (Success) | Test Value (Failure) |
|-------|---------------------|---------------------|
| **Document Type** | Passport | Passport |
| **First Name** | Any name | Any name |
| **Last Name** | Any name | Any name |
| **Document Number** | Any number | Any number |
| **Date of Birth** | Any date (18+ years ago) | Any date |
| **Country** | US | US |
| **Test Outcome** | ✅ Success (default) | ❌ Requires Review |

**Actions on Stripe Testing Page:**

1. **Upload Document**: Click "Upload test document"
   - In test mode, Stripe provides a mock document upload
   - Select "Success" or "Requires Review" outcome

2. **Take Selfie** (ENHANCED/INSTITUTIONAL only):
   - Click "Take selfie"
   - Stripe provides mock selfie capture in test mode
   - Select matching/non-matching outcome

3. **Click Submit/Continue**

### Step 3: Return to VerifyOnce

After clicking Submit on the Stripe page, you should be **automatically redirected** back to:

```
http://localhost:3000/verification/{id}/status?session_id=vs_...
```

**What happens behind the scenes:**

1. Stripe redirects to your `return_url` (configured in session creation)
2. Your status page calls `/api/verifications/[id]/complete-session`
3. Server fetches verification results from Stripe
4. Updates database status
5. Creates Solana attestation (if approved)
6. Shows results to user

**Expected logs:**

```
[Complete Session] === COMPLETING VERIFICATION SESSION ===
[Complete Session] Fetching Stripe verification session: vs_...
[Complete Session] ✓ Retrieved session from Stripe
[Complete Session] Stripe session status: verified
[Complete Session] ✅ Session verified, retrieving report...
[Complete Session] Document verified: true
[Complete Session] Selfie verified: true
[Complete Session] All checks passed: true
[Complete Session] ✅ Verification approved, creating attestation...
[Complete Session] ✅ Successfully processed verification
```

### Step 4: Verify Webhook Delivery

In your Stripe CLI terminal (Terminal 2), you should see:

```
2025-10-30 10:30:45   --> identity.verification_session.verified [evt_...]
2025-10-30 10:30:45  <--  [200] POST http://localhost:3000/api/webhooks/stripe [evt_...]
```

**Expected webhook logs in your dev server:**

```
[Stripe Webhook] === WEBHOOK RECEIVED ===
[Stripe Webhook] ✓ Signature present, webhook secret configured
[Stripe Webhook] Event type: identity.verification_session.verified
[Stripe Webhook] Event ID: evt_...
[Stripe Webhook] Metadata: { verifyonce_verification_id: '...', ... }
[Stripe Webhook] ✓ Successfully processed webhook
```

## Troubleshooting

### Issue: Redirect Not Working

**Symptom**: Stuck on Stripe's testing page after clicking submit

**Possible causes:**

1. **`return_url` not configured properly**
   - Check session creation logs: Should show `return_url: http://localhost:3000/verification/...`
   - Verify `NEXT_PUBLIC_APP_URL` is set in `.env.local`

2. **Using wrong Stripe testing interface**
   - Make sure you started from your app, not directly accessing Stripe's testing page
   - The session must be created through your API

3. **Session creation failed**
   - Check console for errors during session creation
   - Verify `STRIPE_SECRET_KEY` is set correctly

### Issue: Webhook Not Received

**Symptom**: No webhook logs in dev server, verification stays in PENDING

**Possible causes:**

1. **Stripe CLI not running**
   - Ensure `stripe listen` is running in Terminal 2
   - Should show "Ready!" message

2. **`STRIPE_WEBHOOK_SECRET` not set or incorrect**
   - Copy secret from Stripe CLI output
   - Add to `.env.local`
   - **Restart dev server** to load new env var

3. **Wrong webhook endpoint**
   - Verify forwarding to `localhost:3000/api/webhooks/stripe`
   - Check port matches your dev server

**To verify webhook secret is loaded:**
```bash
curl http://localhost:3000/api/health/stripe
```

### Issue: Verification Stays PENDING

**Symptom**: Status page shows "Verification in progress" indefinitely

**Possible causes:**

1. **Verification not completed on Stripe's page**
   - Go back and complete the verification flow
   - Click all required steps (document + selfie if needed)

2. **Session status is `requires_input`**
   - Logs show: `[Complete Session] ⏳ Session requires input`
   - Return to Stripe page and complete verification

3. **Webhook secret mismatch**
   - Check webhook logs for signature verification errors
   - Update `STRIPE_WEBHOOK_SECRET` with correct value

### Issue: Error "Session does not match verification"

**Symptom**: `[Complete Session] ❌ Session verification ID mismatch`

**Cause**: Using a session ID from a different verification

**Solution**: Start fresh verification flow from your app

### Issue: Error "STRIPE_WEBHOOK_SECRET not configured"

**Symptom**: Webhook endpoint returns 500 error

**Solution**:
1. Get webhook secret: `stripe listen --forward-to localhost:3000/api/webhooks/stripe --print-secret`
2. Add to `.env.local`: `STRIPE_WEBHOOK_SECRET=whsec_...`
3. Restart dev server: `npm run dev`

## Testing Different Scenarios

### ✅ Success Case (BASIC)

1. Start BASIC verification
2. Upload test document (Success outcome)
3. Submit
4. Should redirect back with APPROVED status

### ✅ Success Case (ENHANCED)

1. Start ENHANCED verification
2. Upload test document (Success outcome)
3. Take selfie (Matching outcome)
4. Submit
5. Should redirect back with APPROVED status

### ❌ Failure Case (Document Rejected)

1. Start verification
2. Upload test document (Requires Review outcome)
3. Submit
4. Should redirect back with REJECTED status

### ⏳ Incomplete Case

1. Start verification
2. Open Stripe page but don't complete
3. Go back to status page
4. Should show "Verification not yet completed"

### ❌ Canceled Case

1. Start verification
2. On Stripe page, close browser or click cancel
3. Return to app
4. Should show REJECTED status

## Production Setup

For production deployment, you'll need to register a webhook endpoint in the Stripe Dashboard instead of using the CLI.

### Steps:

1. Go to [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks)
2. Click "+ Add endpoint"
3. Enter your production URL: `https://yourdomain.com/api/webhooks/stripe`
4. Select events to listen to:
   - `identity.verification_session.verified`
   - `identity.verification_session.requires_input`
   - `identity.verification_session.canceled`
5. Copy the webhook signing secret
6. Add to production environment: `STRIPE_WEBHOOK_SECRET=whsec_...`

## Verification Flow Diagram

```
User → [Start Verification] → Your App
                                   ↓
                     Create Stripe Session (return_url set)
                                   ↓
                          Redirect to Stripe
                                   ↓
         User completes verification on Stripe's page
                                   ↓
                    ┌──────────────┴──────────────┐
                    ↓                             ↓
          Stripe redirects to return_url    Stripe sends webhook
                    ↓                             ↓
         /verification/{id}/status          /api/webhooks/stripe
                    ↓                             ↓
    Call /complete-session endpoint      Process webhook event
                    ↓                             ↓
         Fetch results from Stripe      Update verification status
                    ↓                             ↓
         Update database & create attestation    ↓
                    ↓                             ↓
         Show success/failure to user  ←─────────┘
```

## Key Logging Patterns

Watch for these log patterns to understand what's happening:

**Session Creation:**
```
[Stripe Session] Creating verification session
[Stripe Session] Session created successfully
```

**Redirect Return:**
```
[Complete Session] === COMPLETING VERIFICATION SESSION ===
[Complete Session] Stripe session status: verified
```

**Webhook Receipt:**
```
[Stripe Webhook] === WEBHOOK RECEIVED ===
[Stripe Webhook] Event type: identity.verification_session.verified
```

**Success:**
```
[Complete Session] ✅ Verification approved, creating attestation...
[Complete Session] ✅ Attestation created
[Complete Session] ✅ Successfully processed verification
```

## Need Help?

If you're still experiencing issues:

1. Check the [console logs](#key-logging-patterns) for detailed error messages
2. Use the health check endpoint: `GET /api/health/stripe`
3. Verify all environment variables are set correctly
4. Ensure Stripe CLI is running and forwarding webhooks
5. Review the [Stripe Identity Documentation](https://stripe.com/docs/identity)

## Quick Reference

```bash
# Check Stripe CLI version
stripe --version

# Login to Stripe
stripe login

# Start webhook forwarding
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Get webhook secret
stripe listen --forward-to localhost:3000/api/webhooks/stripe --print-secret

# Test webhook endpoint
curl http://localhost:3000/api/webhooks/stripe

# Check health endpoint
curl http://localhost:3000/api/health/stripe
```
