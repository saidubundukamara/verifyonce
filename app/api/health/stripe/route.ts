import { NextResponse } from 'next/server';
import Stripe from 'stripe';

/**
 * GET /api/health/stripe
 *
 * Health check endpoint for Stripe Identity configuration.
 * Verifies that all required Stripe environment variables are set
 * and that we can communicate with the Stripe API.
 *
 * Public endpoint
 */
export async function GET() {
  try {
    const checks = {
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
      checks: {
        stripeSecretKey: {
          configured: !!process.env.STRIPE_SECRET_KEY,
          valid: false,
          message: '',
        },
        stripeWebhookSecret: {
          configured: !!process.env.STRIPE_WEBHOOK_SECRET,
          message: '',
        },
        appUrl: {
          configured: !!process.env.NEXT_PUBLIC_APP_URL,
          value: process.env.NEXT_PUBLIC_APP_URL || null,
          message: '',
        },
        stripeConnection: {
          connected: false,
          message: '',
        },
      },
      overall: {
        healthy: false,
        ready: false,
        message: '',
      },
    };

    // Check STRIPE_SECRET_KEY
    if (!checks.checks.stripeSecretKey.configured) {
      checks.checks.stripeSecretKey.message =
        '❌ STRIPE_SECRET_KEY not configured. Get it from https://dashboard.stripe.com/test/apikeys';
    } else {
      // Validate key format
      const key = process.env.STRIPE_SECRET_KEY!;
      if (key.startsWith('sk_test_')) {
        checks.checks.stripeSecretKey.message = '✓ Test mode key configured';
        checks.checks.stripeSecretKey.valid = true;
      } else if (key.startsWith('sk_live_')) {
        checks.checks.stripeSecretKey.message = '✓ Live mode key configured';
        checks.checks.stripeSecretKey.valid = true;
      } else {
        checks.checks.stripeSecretKey.message = '⚠️  Invalid key format';
      }
    }

    // Check STRIPE_WEBHOOK_SECRET
    if (!checks.checks.stripeWebhookSecret.configured) {
      checks.checks.stripeWebhookSecret.message =
        '❌ STRIPE_WEBHOOK_SECRET not configured. Run: stripe listen --forward-to localhost:3000/api/webhooks/stripe --print-secret';
    } else {
      const secret = process.env.STRIPE_WEBHOOK_SECRET!;
      if (secret.startsWith('whsec_')) {
        checks.checks.stripeWebhookSecret.message = '✓ Webhook secret configured';
      } else {
        checks.checks.stripeWebhookSecret.message = '⚠️  Invalid webhook secret format';
      }
    }

    // Check NEXT_PUBLIC_APP_URL
    if (!checks.checks.appUrl.configured) {
      checks.checks.appUrl.message = '⚠️  NEXT_PUBLIC_APP_URL not set, using default';
    } else {
      checks.checks.appUrl.message = `✓ App URL configured: ${checks.checks.appUrl.value}`;
    }

    // Test Stripe API connection
    if (checks.checks.stripeSecretKey.configured && checks.checks.stripeSecretKey.valid) {
      try {
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
          apiVersion: '2025-09-30.clover',
        });

        // Try to retrieve account details
        const account = await stripe.accounts.retrieve();

        checks.checks.stripeConnection.connected = true;
        checks.checks.stripeConnection.message = `✓ Connected to Stripe account: ${account.id}`;
      } catch (error) {
        checks.checks.stripeConnection.message =
          `❌ Failed to connect to Stripe: ${error instanceof Error ? error.message : 'Unknown error'}`;
      }
    } else {
      checks.checks.stripeConnection.message = '⚠️  Cannot test connection without valid secret key';
    }

    // Determine overall health
    const allConfigured =
      checks.checks.stripeSecretKey.configured &&
      checks.checks.stripeWebhookSecret.configured &&
      checks.checks.appUrl.configured;

    const allValid =
      checks.checks.stripeSecretKey.valid &&
      checks.checks.stripeConnection.connected;

    checks.overall.healthy = allConfigured;
    checks.overall.ready = allValid;

    if (checks.overall.ready) {
      checks.overall.message = '✅ Stripe Identity is fully configured and ready';
    } else if (checks.overall.healthy) {
      checks.overall.message = '⚠️  Configuration issues detected. See details above.';
    } else {
      checks.overall.message = '❌ Critical configuration missing. See details above.';
    }

    // Return appropriate status code
    const statusCode = checks.overall.ready ? 200 : checks.overall.healthy ? 207 : 503;

    return NextResponse.json(checks, { status: statusCode });
  } catch (error) {
    console.error('[Health Check] Error:', error);

    return NextResponse.json(
      {
        timestamp: new Date().toISOString(),
        error: 'Health check failed',
        message: error instanceof Error ? error.message : 'Unknown error',
        overall: {
          healthy: false,
          ready: false,
          message: '❌ Health check encountered an error',
        },
      },
      { status: 500 }
    );
  }
}
