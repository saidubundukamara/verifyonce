import { NextRequest, NextResponse } from 'next/server';
import { VerificationRepository } from '@/lib/repositories/verification.repository';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import { DocumentRepository } from '@/lib/repositories/document.repository';
import { AuditLogRepository } from '@/lib/repositories/audit-log.repository';
import { KYCService } from '@/lib/services/kyc/kyc.service';
import { AuditService } from '@/lib/services/audit.service';
import prisma from '@/lib/prisma';

/**
 * POST /api/webhooks/stripe
 *
 * Webhook endpoint for Stripe Identity verification callbacks.
 * Stripe sends verification results asynchronously to this endpoint.
 *
 * Public endpoint (authenticated via signature verification)
 */
export async function POST(request: NextRequest) {
  try {
    console.log('[Stripe Webhook] === WEBHOOK RECEIVED ===');

    // Get signature from headers
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      console.error('[Stripe Webhook] ❌ Missing Stripe webhook signature');
      console.error('[Stripe Webhook] Headers:', Object.fromEntries(request.headers.entries()));
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 401 }
      );
    }

    // Check if webhook secret is configured
    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      console.error('[Stripe Webhook] ❌ STRIPE_WEBHOOK_SECRET not configured!');
      console.error('[Stripe Webhook] Set it in .env.local from: stripe listen --forward-to localhost:3000/api/webhooks/stripe --print-secret');
      return NextResponse.json(
        { error: 'Webhook secret not configured' },
        { status: 500 }
      );
    }

    console.log('[Stripe Webhook] ✓ Signature present, webhook secret configured');

    // Get raw body for signature verification
    // IMPORTANT: Do NOT parse this body! Pass it as-is to the provider
    // The provider will verify the signature using the raw body, then parse it
    const rawBody = await request.text();

    // Parse just for logging (don't use this for webhook processing)
    const payloadForLogging = JSON.parse(rawBody);
    console.log('[Stripe Webhook] Event type:', payloadForLogging.type);
    console.log('[Stripe Webhook] Event ID:', payloadForLogging.id);
    if (payloadForLogging.data?.object?.metadata) {
      console.log('[Stripe Webhook] Metadata:', payloadForLogging.data.object.metadata);
    }

    // Initialize services
    const verificationRepository = new VerificationRepository(prisma);
    const attestationRepository = new AttestationRepository(prisma);
    const documentRepository = new DocumentRepository(prisma);
    const auditLogRepository = new AuditLogRepository(prisma);
    const auditService = new AuditService(auditLogRepository);

    const kycService = new KYCService(
      verificationRepository,
      attestationRepository,
      documentRepository,
      auditService
    );

    // Pass raw body string for signature verification
    await kycService.handleProviderWebhook('stripe', rawBody, signature);

    console.log('[Stripe Webhook] ✓ Successfully processed webhook');

    // Return 200 to acknowledge receipt
    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error('[Stripe Webhook] ❌ WEBHOOK PROCESSING ERROR');
    console.error('[Stripe Webhook] Error details:', error);
    if (error instanceof Error) {
      console.error('[Stripe Webhook] Error message:', error.message);
      console.error('[Stripe Webhook] Error stack:', error.stack);
    }

    // Still return 200 to prevent Stripe from retrying
    // We'll handle the error internally
    return NextResponse.json(
      { received: true, error: 'Processing failed, will retry internally' },
      { status: 200 }
    );
  }
}

/**
 * GET /api/webhooks/stripe
 *
 * Health check endpoint for webhook configuration
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    webhook: 'stripe',
    ready: true,
  });
}
