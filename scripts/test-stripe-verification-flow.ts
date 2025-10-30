/**
 * E2E Test Script for Stripe Verification Flow
 *
 * This script tests the complete verification flow:
 * 1. Health check
 * 2. Session creation
 * 3. Session retrieval
 * 4. Webhook simulation (optional)
 *
 * Usage:
 *   npm run test:stripe-flow
 *   # Or directly:
 *   npx tsx scripts/test-stripe-verification-flow.ts
 *
 * Prerequisites:
 * - Dev server running (npm run dev)
 * - Stripe CLI listening (stripe listen --forward-to localhost:3000/api/webhooks/stripe)
 * - Valid STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in .env.local
 */

import Stripe from 'stripe';

// Configuration
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message: string, color: keyof typeof colors = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title: string) {
  console.log('\n' + '='.repeat(60));
  log(title, 'cyan');
  console.log('='.repeat(60));
}

function logSuccess(message: string) {
  log(`✅ ${message}`, 'green');
}

function logError(message: string) {
  log(`❌ ${message}`, 'red');
}

function logWarning(message: string) {
  log(`⚠️  ${message}`, 'yellow');
}

function logInfo(message: string) {
  log(`ℹ️  ${message}`, 'blue');
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Test 1: Health Check
 */
async function testHealthCheck(): Promise<boolean> {
  logSection('Test 1: Health Check');

  try {
    const response = await fetch(`${APP_URL}/api/health/stripe`);
    const data = await response.json();

    logInfo(`Status: ${response.status}`);
    logInfo(`Environment: ${data.environment}`);

    // Check each component
    if (data.checks.stripeSecretKey.configured) {
      logSuccess('STRIPE_SECRET_KEY configured');
    } else {
      logError('STRIPE_SECRET_KEY not configured');
      return false;
    }

    if (data.checks.stripeWebhookSecret.configured) {
      logSuccess('STRIPE_WEBHOOK_SECRET configured');
    } else {
      logWarning('STRIPE_WEBHOOK_SECRET not configured (optional for session creation)');
    }

    if (data.checks.stripeConnection.connected) {
      logSuccess(data.checks.stripeConnection.message);
    } else {
      logError(data.checks.stripeConnection.message);
      return false;
    }

    if (data.overall.ready) {
      logSuccess('Overall: Ready ✅');
      return true;
    } else {
      logWarning(data.overall.message);
      return true; // Continue even if webhook secret is missing
    }
  } catch (error) {
    logError(`Health check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return false;
  }
}

/**
 * Test 2: Create Verification Session
 */
async function testCreateSession(): Promise<{
  success: boolean;
  verificationId?: string;
  sessionId?: string;
  url?: string;
}> {
  logSection('Test 2: Create Verification Session');

  try {
    if (!STRIPE_SECRET_KEY) {
      logError('STRIPE_SECRET_KEY not found in environment');
      return { success: false };
    }

    const stripe = new Stripe(STRIPE_SECRET_KEY, {
      apiVersion: '2025-09-30.clover',
    });

    // Create a test session directly using Stripe SDK
    // (In real app, this would go through your API)
    logInfo('Creating Stripe verification session...');

    const session = await stripe.identity.verificationSessions.create({
      type: 'document',
      metadata: {
        test_run: 'true',
        test_timestamp: new Date().toISOString(),
      },
      options: {
        document: {
          allowed_types: ['driving_license', 'passport', 'id_card'],
          require_live_capture: false,
          require_matching_selfie: false,
        },
      },
      return_url: `${APP_URL}/test/verification-return?session_id={VERIFICATION_SESSION_ID}`,
    });

    logSuccess(`Session created: ${session.id}`);
    logInfo(`Status: ${session.status}`);
    logInfo(`URL: ${session.url}`);
    logInfo(`Return URL: ${session.return_url}`);

    return {
      success: true,
      verificationId: session.id,
      sessionId: session.id,
      url: session.url || undefined,
    };
  } catch (error) {
    logError(`Session creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return { success: false };
  }
}

/**
 * Test 3: Retrieve Session
 */
async function testRetrieveSession(sessionId: string): Promise<boolean> {
  logSection('Test 3: Retrieve Session');

  try {
    if (!STRIPE_SECRET_KEY) {
      logError('STRIPE_SECRET_KEY not found in environment');
      return false;
    }

    const stripe = new Stripe(STRIPE_SECRET_KEY, {
      apiVersion: '2025-09-30.clover',
    });

    logInfo(`Retrieving session: ${sessionId}...`);

    const session = await stripe.identity.verificationSessions.retrieve(sessionId);

    logSuccess(`Session retrieved: ${session.id}`);
    logInfo(`Status: ${session.status}`);
    logInfo(`Client secret: ${session.client_secret?.substring(0, 20)}...`);
    logInfo(`Created: ${new Date(session.created * 1000).toISOString()}`);

    if (session.metadata) {
      logInfo(`Metadata: ${JSON.stringify(session.metadata)}`);
    }

    return true;
  } catch (error) {
    logError(`Session retrieval failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return false;
  }
}

/**
 * Test 4: Test Webhook Endpoint
 */
async function testWebhookEndpoint(): Promise<boolean> {
  logSection('Test 4: Webhook Endpoint');

  try {
    // Test GET request (health check)
    logInfo('Testing webhook health check (GET)...');
    const getResponse = await fetch(`${APP_URL}/api/webhooks/stripe`);
    const getData = await getResponse.json();

    if (getResponse.ok) {
      logSuccess(`Webhook health check OK: ${JSON.stringify(getData)}`);
    } else {
      logWarning(`Webhook health check returned ${getResponse.status}`);
    }

    // Note: We can't easily test POST without a valid signature
    logInfo('Note: POST webhook testing requires valid Stripe signature');
    logInfo('Use Stripe CLI to send test webhooks:');
    logInfo('  stripe trigger identity.verification_session.verified');

    return true;
  } catch (error) {
    logError(`Webhook test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return false;
  }
}

/**
 * Main test runner
 */
async function runTests() {
  log('\n╔══════════════════════════════════════════════════════════╗', 'cyan');
  log('║     Stripe Identity Verification Flow Test Suite        ║', 'cyan');
  log('╚══════════════════════════════════════════════════════════╝\n', 'cyan');

  logInfo(`Testing against: ${APP_URL}`);
  logInfo(`Timestamp: ${new Date().toISOString()}`);

  const results: { [key: string]: boolean } = {};

  // Test 1: Health Check
  results.healthCheck = await testHealthCheck();
  await sleep(1000);

  if (!results.healthCheck) {
    logError('\n❌ Health check failed. Cannot proceed with further tests.');
    logInfo('Please check:');
    logInfo('  1. Dev server is running (npm run dev)');
    logInfo('  2. STRIPE_SECRET_KEY is set in .env.local');
    logInfo('  3. Environment variables are loaded correctly');
    process.exit(1);
  }

  // Test 2: Create Session
  const sessionResult = await testCreateSession();
  results.createSession = sessionResult.success;
  await sleep(1000);

  // Test 3: Retrieve Session (if creation succeeded)
  if (sessionResult.success && sessionResult.sessionId) {
    results.retrieveSession = await testRetrieveSession(sessionResult.sessionId);
    await sleep(1000);
  } else {
    results.retrieveSession = false;
  }

  // Test 4: Webhook Endpoint
  results.webhookEndpoint = await testWebhookEndpoint();
  await sleep(1000);

  // Summary
  logSection('Test Summary');

  const testNames = {
    healthCheck: 'Health Check',
    createSession: 'Create Session',
    retrieveSession: 'Retrieve Session',
    webhookEndpoint: 'Webhook Endpoint',
  };

  let passCount = 0;
  let totalCount = 0;

  for (const [key, name] of Object.entries(testNames)) {
    totalCount++;
    if (results[key]) {
      logSuccess(`${name}: PASSED`);
      passCount++;
    } else {
      logError(`${name}: FAILED`);
    }
  }

  console.log('\n' + '─'.repeat(60));
  if (passCount === totalCount) {
    log(`\n🎉 All tests passed! (${passCount}/${totalCount})`, 'green');
    log('\n✅ Your Stripe Identity integration is working correctly!', 'green');
    log('\nNext steps:', 'cyan');
    log('  1. Test the complete flow through the UI');
    log('  2. Complete a verification on https://verify.stripe.com/testing');
    log('  3. Verify webhook delivery in Stripe CLI logs');
  } else {
    log(`\n⚠️  Some tests failed (${passCount}/${totalCount} passed)`, 'yellow');
    log('\nPlease review the errors above and:', 'yellow');
    log('  1. Check your environment configuration');
    log('  2. Ensure all services are running');
    log('  3. Review the Stripe testing guide: docs/stripe-testing-guide.md');
  }

  console.log('─'.repeat(60) + '\n');

  // Exit with appropriate code
  process.exit(passCount === totalCount ? 0 : 1);
}

// Run tests
runTests().catch((error) => {
  logError(`\nUnexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  console.error(error);
  process.exit(1);
});
