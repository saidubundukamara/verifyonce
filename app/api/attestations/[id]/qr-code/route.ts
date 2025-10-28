import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth';
import { AttestationRepository } from '@/lib/repositories/attestation.repository';
import QRCode from 'qrcode';
import crypto from 'crypto';

/**
 * GET /api/attestations/:id/qr-code
 * Generate QR code for attestation sharing
 */
export const GET = withAuth(async (request: NextRequest, { userId, params }) => {
  try {
    const { id } = params;
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'dataUrl'; // dataUrl, svg, png
    const size = parseInt(searchParams.get('size') || '300');
    const errorCorrectionLevel = (searchParams.get('errorCorrectionLevel') || 'M') as 'L' | 'M' | 'Q' | 'H';

    const attestationRepository = new AttestationRepository();

    // Fetch attestation
    const attestation = await attestationRepository.findById(id);

    if (!attestation) {
      return NextResponse.json(
        { success: false, error: 'Attestation not found' },
        { status: 404 }
      );
    }

    // Verify ownership
    if (attestation.userId !== userId) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    // Check if attestation is active
    if (!attestation.isActive || attestation.revokedAt) {
      return NextResponse.json(
        { success: false, error: 'Cannot generate QR code for revoked attestation' },
        { status: 400 }
      );
    }

    // Generate verification URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://verifyonce.com';
    const verifyUrl = `${baseUrl}/verify/${attestation.attestationId}`;

    // Determine Solana network
    const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    const solscanUrl = `https://solscan.io/tx/${attestation.transactionSignature}?cluster=${network}`;

    // Create QR code data with signature for integrity
    const qrData = {
      type: 'verifyonce_attestation',
      version: '1.0',
      attestation_id: attestation.attestationId,
      verify_url: verifyUrl,
      level: attestation.verificationLevel,
      expires_at: attestation.expiresAt.toISOString(),
      blockchain: 'solana',
      network,
      tx_signature: attestation.transactionSignature,
      solscan_url: solscanUrl,
      signature: generateSignature(attestation.attestationId),
    };

    const qrDataString = JSON.stringify(qrData);

    // Generate QR code based on requested format
    let qrCode: string | Buffer;

    if (format === 'svg') {
      qrCode = await QRCode.toString(qrDataString, {
        type: 'svg',
        width: size,
        errorCorrectionLevel,
      });

      return new NextResponse(qrCode, {
        headers: {
          'Content-Type': 'image/svg+xml',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    } else if (format === 'png') {
      qrCode = await QRCode.toBuffer(qrDataString, {
        width: size,
        errorCorrectionLevel,
        type: 'png',
      });

      return new NextResponse(new Uint8Array(qrCode), {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    } else {
      // Default: data URL
      qrCode = await QRCode.toDataURL(qrDataString, {
        width: size,
        errorCorrectionLevel,
      });

      const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
      const solscanUrl = `https://solscan.io/tx/${attestation.transactionSignature}?cluster=${network}`;

      return NextResponse.json({
        success: true,
        qrCode,
        qrData: {
          verifyUrl,
          attestationId: attestation.attestationId,
          level: attestation.verificationLevel,
          expiresAt: attestation.expiresAt,
          transactionSignature: attestation.transactionSignature,
          solscanUrl,
          network,
          blockchain: 'solana',
        },
      });
    }
  } catch (error) {
    console.error('Error generating QR code:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate QR code' },
      { status: 500 }
    );
  }
});

function generateSignature(attestationId: string): string {
  const secret = process.env.QR_CODE_SECRET || 'default-secret-change-me';
  return crypto
    .createHmac('sha256', secret)
    .update(attestationId)
    .digest('hex')
    .substring(0, 16); // First 16 chars for brevity
}
