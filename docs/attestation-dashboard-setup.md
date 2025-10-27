# Attestation Dashboard Setup Guide

**Created:** 2025-10-24
**Status:** ✅ Complete

This guide covers the complete Attestation Dashboard implementation for VerifyOnce.

---

## Overview

The Attestation Dashboard allows users to view, manage, share, and revoke their blockchain-verified identity attestations.

### Features Implemented

- ✅ List all user attestations with filtering
- ✅ View detailed attestation information
- ✅ Generate QR codes for sharing
- ✅ Create shareable links with expiry
- ✅ Revoke attestations with reason tracking
- ✅ Public verification endpoint
- ✅ Blockchain explorer integration
- ✅ Real-time status indicators

---

## Installation

### 1. Install Dependencies

```bash
npm install qrcode nanoid
npm install --save-dev @types/qrcode
```

### 2. Environment Variables

Add to your `.env.local`:

```bash
# QR Code Secret (for signature generation)
QR_CODE_SECRET=your-secret-key-change-in-production

# App URL (for QR code and share links)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Solana Network (for explorer links)
NEXT_PUBLIC_SOLANA_NETWORK=devnet
```

---

## File Structure

```
app/
├── api/attestations/
│   ├── route.ts                    # List attestations
│   └── [id]/
│       ├── route.ts                # Get attestation details
│       ├── revoke/route.ts         # Revoke attestation
│       ├── qr-code/route.ts        # Generate QR code
│       ├── share/route.ts          # Create/list shares
│       └── verify/route.ts         # Public verification
│
├── attestations/
│   ├── page.tsx                    # Main dashboard
│   └── [id]/page.tsx              # Detail view
│
components/attestations/
├── AttestationCard.tsx             # Individual attestation card
├── AttestationList.tsx             # List with filters
├── QRCodeViewer.tsx                # QR code display
├── ShareAttestationModal.tsx       # Share interface
└── RevokeConfirmationModal.tsx     # Revoke confirmation
```

---

## API Endpoints

### GET /api/attestations

List all attestations for the authenticated user.

**Query Parameters:**
- `filter` (optional): `all` | `active` | `expiring` | `expired` | `revoked`
- `level` (optional): `BASIC` | `ENHANCED` | `INSTITUTIONAL`

**Response:**
```json
{
  "success": true,
  "attestations": [
    {
      "id": "att_xyz123",
      "attestationId": "sol_abc456",
      "verificationLevel": "ENHANCED",
      "jurisdiction": "US",
      "issuedAt": "2025-01-01T00:00:00Z",
      "expiresAt": "2028-01-01T00:00:00Z",
      "revokedAt": null,
      "isActive": true,
      "status": "active",
      "transactionSignature": "4x..."
    }
  ],
  "stats": {
    "total": 5,
    "active": 3,
    "expiring": 1,
    "expired": 0,
    "revoked": 1
  }
}
```

---

### GET /api/attestations/:id

Get detailed information about a specific attestation.

**Response:**
```json
{
  "success": true,
  "attestation": {
    "id": "att_xyz123",
    "attestationId": "sol_abc456",
    "attestationHash": "0x...",
    "transactionSignature": "4x...",
    "schemaId": "kyc_v1",
    "verificationLevel": "ENHANCED",
    "jurisdiction": "US",
    "amlCompliant": true,
    "riskScore": 15,
    "biometricVerified": true,
    "issuedAt": "2025-01-01T00:00:00Z",
    "expiresAt": "2028-01-01T00:00:00Z",
    "explorerUrl": "https://explorer.solana.com/tx/...",
    "verification": {
      "id": "ver_123",
      "status": "APPROVED",
      "provider": "STRIPE"
    }
  }
}
```

---

### POST /api/attestations/:id/revoke

Revoke an attestation (both on-chain and in database).

**Request Body:**
```json
{
  "reason": "Identity information changed"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Attestation revoked successfully",
  "attestation": {
    "id": "att_xyz123",
    "revokedAt": "2025-10-24T12:00:00Z",
    "revocationReason": "Identity information changed",
    "isActive": false
  }
}
```

---

### GET /api/attestations/:id/qr-code

Generate a QR code for attestation sharing.

**Query Parameters:**
- `format` (optional): `dataUrl` | `svg` | `png` (default: `dataUrl`)
- `size` (optional): number in pixels (default: 300)
- `errorCorrectionLevel` (optional): `L` | `M` | `Q` | `H` (default: `M`)

**Response (dataUrl format):**
```json
{
  "success": true,
  "qrCode": "data:image/png;base64,...",
  "qrData": {
    "verifyUrl": "https://verifyonce.com/verify/sol_abc456",
    "attestationId": "sol_abc456",
    "level": "ENHANCED",
    "expiresAt": "2028-01-01T00:00:00Z"
  }
}
```

**Response (png/svg format):**
Returns raw image data with appropriate Content-Type header.

---

### POST /api/attestations/:id/share

Create a shareable link for an attestation.

**Request Body:**
```json
{
  "sharedWith": "app@example.com",
  "appName": "Coinbase",
  "accessType": "verify",
  "expiresIn": 30,
  "dataFields": ["kycLevel", "jurisdiction"]
}
```

**Response:**
```json
{
  "success": true,
  "share": {
    "id": "sh_xyz123",
    "deepLink": "https://verifyonce.com/verify/shared/sh_xyz123",
    "qrCodeUrl": "https://verifyonce.com/api/attestations/att_xyz123/qr-code?shareId=sh_xyz123",
    "sharedWith": "app@example.com",
    "appName": "Coinbase",
    "expiresAt": "2025-11-23T00:00:00Z",
    "createdAt": "2025-10-24T00:00:00Z"
  }
}
```

---

### GET /api/attestations/:id/verify

Publicly verify an attestation (no authentication required).

**Response (Valid):**
```json
{
  "valid": true,
  "attestation": {
    "id": "sol_abc456",
    "verificationLevel": "ENHANCED",
    "jurisdiction": "US",
    "issuedAt": "2025-01-01T00:00:00Z",
    "expiresAt": "2028-01-01T00:00:00Z",
    "amlCompliant": true,
    "biometricVerified": true,
    "transactionSignature": "4x...",
    "explorerUrl": "https://explorer.solana.com/tx/..."
  },
  "verification": {
    "hashMatch": true,
    "onChain": null,
    "verifiedAt": "2025-10-24T12:00:00Z"
  },
  "message": "Attestation is valid and verified"
}
```

**Response (Invalid - Revoked):**
```json
{
  "valid": false,
  "reason": "Attestation has been revoked",
  "attestation": {
    "id": "sol_abc456",
    "revokedAt": "2025-10-20T00:00:00Z",
    "revocationReason": "User request"
  }
}
```

---

## UI Components

### AttestationCard

Displays a single attestation with status badge and action buttons.

**Props:**
```typescript
interface AttestationCardProps {
  attestation: {
    id: string;
    attestationId: string;
    verificationLevel: 'BASIC' | 'ENHANCED' | 'INSTITUTIONAL';
    jurisdiction: string;
    issuedAt: Date;
    expiresAt: Date;
    status: 'active' | 'expiring' | 'expired' | 'revoked';
  };
  onViewDetails?: () => void;
  onShare?: () => void;
  onRevoke?: () => void;
}
```

**Features:**
- Color-coded verification levels
- Status badges (active, expiring, expired, revoked)
- Quick action buttons
- Blockchain explorer link

---

### AttestationList

Grid layout with filtering and statistics.

**Features:**
- Filter by status (all, active, expiring, expired, revoked)
- Filter by level (all, basic, enhanced, institutional)
- Statistics overview
- Responsive grid layout
- Empty state with CTA

---

### QRCodeViewer

QR code generation and display.

**Features:**
- Configurable size
- Download as PNG
- Copy verification URL
- Usage instructions

---

### ShareAttestationModal

Multi-method sharing interface.

**Sharing Methods:**
1. **QR Code** - Scan to verify
2. **Share Link** - Copy and share URL
3. **Email** - Send via email (coming soon)

**Features:**
- Configurable link expiry (1-365 days)
- Optional app name tracking
- Selective disclosure (future)

---

### RevokeConfirmationModal

Safe revocation workflow with reason tracking.

**Features:**
- Predefined revocation reasons
- Custom reason input
- Confirmation warnings
- Loading states

---

## Usage Examples

### Accessing the Dashboard

```typescript
// Navigate to attestations page
router.push('/attestations');

// Navigate to specific attestation
router.push('/attestations/att_xyz123');
```

### Fetching Attestations

```typescript
// In a React component
const [attestations, setAttestations] = useState([]);

async function loadAttestations() {
  const response = await fetch('/api/attestations?filter=active');
  const data = await response.json();
  setAttestations(data.attestations);
}
```

### Generating QR Code

```typescript
async function generateQR(attestationId: string) {
  const response = await fetch(`/api/attestations/${attestationId}/qr-code`);
  const data = await response.json();

  // Display QR code
  setQrCode(data.qrCode);
}
```

### Creating Share Link

```typescript
async function createShare(attestationId: string) {
  const response = await fetch(`/api/attestations/${attestationId}/share`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      appName: 'My App',
      expiresIn: 30,
    }),
  });

  const data = await response.json();
  console.log('Share link:', data.share.deepLink);
}
```

---

## Database Migrations

No new migrations needed - all required tables already exist in the Prisma schema:

- ✅ `Attestation` model
- ✅ `AttestationShare` model
- ✅ `AuditLog` model

---

## Testing Checklist

### Manual Testing

- [ ] Install dependencies (`npm install`)
- [ ] Set environment variables
- [ ] Navigate to `/attestations`
- [ ] Verify empty state shows for new users
- [ ] Create a test attestation (via verification flow)
- [ ] Verify attestation appears in list
- [ ] Click "View Details" and check detail page
- [ ] Generate QR code and verify it displays
- [ ] Download QR code and verify file
- [ ] Create share link and verify URL
- [ ] Copy share link and test in new tab
- [ ] Revoke attestation and verify status changes
- [ ] Check blockchain explorer link works
- [ ] Test public verification endpoint

### Filter Testing

- [ ] Filter by "Active" - shows only active attestations
- [ ] Filter by "Expiring" - shows attestations expiring within 30 days
- [ ] Filter by "Expired" - shows expired attestations
- [ ] Filter by "Revoked" - shows revoked attestations
- [ ] Filter by verification level (Basic, Enhanced, Institutional)
- [ ] Combine filters (e.g., Active + Enhanced)

### Edge Cases

- [ ] Attempt to revoke already revoked attestation (should fail)
- [ ] Generate QR for revoked attestation (should fail)
- [ ] Access attestation details for non-owned attestation (should fail 403)
- [ ] Verify expired attestation (should return invalid)
- [ ] Test malformed attestation IDs (should return 404)

---

## Security Considerations

### Authentication

- ✅ All user-specific endpoints require authentication via Privy
- ✅ Ownership verification before allowing actions
- ✅ Public verification endpoint is read-only

### Authorization

- ✅ Users can only view/manage their own attestations
- ✅ Share links have configurable expiry
- ✅ Revocation requires reason for audit trail

### Data Protection

- ✅ QR codes include HMAC signature for integrity
- ✅ Attestation hashes verified before displaying as valid
- ✅ All actions logged to audit trail

---

## Troubleshooting

### QR Code Not Generating

**Problem:** QR code fails to generate or shows error.

**Solution:**
1. Check `qrcode` package is installed
2. Verify attestation exists and is accessible
3. Check environment variable `NEXT_PUBLIC_APP_URL` is set

### Share Links Not Working

**Problem:** Share links return 404 or access denied.

**Solution:**
1. Verify `AttestationShare` was created in database
2. Check share hasn't expired
3. Verify share ID is correct in URL

### Revocation Fails

**Problem:** Attestation revocation returns error.

**Solution:**
1. Check attestation isn't already revoked
2. Verify user owns the attestation
3. Ensure reason is provided in request body

---

## Next Steps

### Recommended Enhancements

1. **Email Sharing** - Implement email delivery for share links
2. **Selective Disclosure** - Allow users to choose which fields to share
3. **Share Analytics** - Track how many times a share link is accessed
4. **Bulk Operations** - Allow revoking multiple attestations at once
5. **Export** - Download attestation data as PDF or JSON

### Integration Points

- Wire up to real Solana Attestation Service (currently placeholder)
- Add webhook notifications for share link access
- Integrate with partner verification APIs

---

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review API endpoint documentation
3. Check browser console for errors
4. Verify all dependencies are installed

---

**Status:** ✅ Attestation Dashboard fully implemented and ready for testing!
