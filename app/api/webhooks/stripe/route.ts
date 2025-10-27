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
    // Get signature from headers
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      console.error('Missing Stripe webhook signature');
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 401 }
      );
    }

    // Get raw body for signature verification
    const body = await request.text();

    console.log('Received Stripe webhook');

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

    // Handle webhook (parse JSON from body string)
    const payload = JSON.parse(body);
    await kycService.handleProviderWebhook('stripe', payload, signature);

    // Return 200 to acknowledge receipt
    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error('Stripe webhook processing error:', error);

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
