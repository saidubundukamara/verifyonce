# VerifyOnce Third-Party Integration Guide

## Welcome to "Verify Once, Use Everywhere"

VerifyOnce provides reusable digital identity attestations powered by Solana Attestation Service (SAS). Users verify their identity once through our platform, and third-party applications can verify that attestation instantly - no need for users to repeat KYC.

### Key Benefits for Integrators

- ⚡ **Instant Verification**: No waiting for users to complete KYC
- 💰 **Cost Savings**: No KYC provider fees per verification
- 🔒 **Privacy-Preserving**: Access only the data you need with user consent
- ✅ **Blockchain-Verified**: Tamper-proof attestations on Solana
- 🌐 **Universal**: Works across crypto and traditional applications

---

## Quick Start

### 1. Get an Attestation ID

Users share their attestation with your application in one of these ways:
- **QR Code**: User shows QR code containing attestation ID
- **Deep Link**: User clicks a share link: `verifyonce.io/share/{attestationId}`
- **Wallet Address**: Look up attestation by user's Solana wallet address
- **Direct Input**: User provides attestation ID manually

### 2. Verify the Attestation

```bash
curl https://verifyonce.io/api/attestations/{attestationId}/verify
```

### 3. Check the Response

```javascript
{
  "valid": true,
  "attestation": {
    "id": "att_abc123xyz",
    "verificationLevel": "ENHANCED",
    "issuedAt": "2025-10-30T12:00:00Z",
    "expiresAt": "2026-10-30T12:00:00Z",
    "amlCompliant": true,
    "biometricVerified": true
  }
}
```

### 4. Grant Access

If `valid: true`, allow the user to proceed with your service!

---

## API Reference

### Verify Attestation

**Endpoint**: `GET /api/attestations/{attestationId}/verify`

**Authentication**: None required (public endpoint)

**Rate Limiting**: 100 requests/minute per IP

**Parameters**:
- `attestationId` (path) - The unique attestation identifier (starts with `att_`)

**Response Schema**:

#### Success Response (valid: true)

```json
{
  "valid": true,
  "attestation": {
    "id": "att_abc123xyz",
    "verificationLevel": "BASIC" | "ENHANCED" | "INSTITUTIONAL",
    "jurisdiction": "US" | "GB" | "EU" | ...,
    "issuedAt": "2025-10-30T12:00:00.000Z",
    "expiresAt": "2026-10-30T12:00:00.000Z",
    "amlCompliant": true,
    "biometricVerified": true,
    "transactionSignature": "2ZE7x9Kq...",
    "schemaId": "schema_kyc_v1",
    "issuer": "VerifyOnce",
    "blockchain": {
      "network": "mainnet" | "devnet" | "testnet",
      "solscanUrl": "https://solscan.io/tx/...",
      "solanaExplorerUrl": "https://explorer.solana.com/tx/...",
      "attestationPdaUrl": "https://solscan.io/account/..."
    }
  },
  "verification": {
    "hashMatch": true,
    "onChainVerified": true,
    "verifiedAt": "2025-10-30T12:05:00.000Z"
  },
  "message": "Attestation is valid and verified"
}
```

#### Failure Responses

**Attestation Not Found (404)**:
```json
{
  "valid": false,
  "error": "Attestation not found",
  "details": "No attestation exists with this ID"
}
```

**Attestation Revoked**:
```json
{
  "valid": false,
  "reason": "Attestation has been revoked",
  "attestation": {
    "id": "att_abc123xyz",
    "revokedAt": "2025-11-15T10:00:00.000Z",
    "revocationReason": "User requested revocation"
  }
}
```

**Attestation Expired**:
```json
{
  "valid": false,
  "reason": "Attestation has expired",
  "attestation": {
    "id": "att_abc123xyz",
    "expiresAt": "2025-06-01T12:00:00.000Z",
    "issuedAt": "2024-06-01T12:00:00.000Z"
  }
}
```

**Server Error (500)**:
```json
{
  "valid": false,
  "error": "Verification failed",
  "details": "An error occurred while verifying the attestation"
}
```

---

## Verification Levels

VerifyOnce offers three verification levels. Choose the appropriate level for your use case:

### BASIC ($5)
**Includes**:
- Government ID verification
- Identity verification

**Best for**:
- Age verification
- Basic identity checks
- Non-financial applications
- Social platforms

### ENHANCED ($15)
**Includes**:
- Everything in BASIC +
- Selfie verification with liveness detection
- Biometric face matching
- Address verification

**Best for**:
- Financial services
- Crypto exchanges
- P2P marketplaces
- Payment platforms

### INSTITUTIONAL ($50)
**Includes**:
- Everything in ENHANCED +
- Enhanced due diligence
- AML/sanctions screening
- Advanced fraud detection

**Best for**:
- Banks and fintechs
- Large exchanges
- Institutional DeFi
- High-value transactions

---

## Code Examples

### JavaScript / TypeScript

```typescript
async function verifyUser(attestationId: string): Promise<boolean> {
  try {
    const response = await fetch(
      `https://verifyonce.io/api/attestations/${attestationId}/verify`
    );

    if (!response.ok) {
      console.error('Verification request failed:', response.status);
      return false;
    }

    const result = await response.json();

    if (!result.valid) {
      console.log('Attestation invalid:', result.reason || result.error);
      return false;
    }

    // Check verification level meets your requirements
    const requiredLevel = 'ENHANCED';
    if (result.attestation.verificationLevel !== requiredLevel) {
      console.log(`Requires ${requiredLevel} verification`);
      return false;
    }

    // Check AML compliance if required
    if (!result.attestation.amlCompliant) {
      console.log('AML compliance check failed');
      return false;
    }

    console.log('User verified successfully:', result.attestation.id);
    return true;

  } catch (error) {
    console.error('Verification error:', error);
    return false;
  }
}

// Usage
const attestationId = 'att_abc123xyz';
const isVerified = await verifyUser(attestationId);

if (isVerified) {
  // Grant access to your service
  console.log('Access granted');
} else {
  // Deny access or ask user to complete verification
  console.log('Access denied');
}
```

### Python

```python
import requests
from typing import Dict, Optional

def verify_user(attestation_id: str) -> bool:
    """
    Verify a user's attestation with VerifyOnce.

    Args:
        attestation_id: The attestation ID to verify

    Returns:
        True if attestation is valid, False otherwise
    """
    try:
        response = requests.get(
            f'https://verifyonce.io/api/attestations/{attestation_id}/verify',
            timeout=10
        )

        if response.status_code != 200:
            print(f'Verification request failed: {response.status_code}')
            return False

        result = response.json()

        if not result.get('valid'):
            reason = result.get('reason') or result.get('error')
            print(f'Attestation invalid: {reason}')
            return False

        attestation = result['attestation']

        # Check verification level
        required_level = 'ENHANCED'
        if attestation['verificationLevel'] != required_level:
            print(f'Requires {required_level} verification')
            return False

        # Check AML compliance
        if not attestation.get('amlCompliant'):
            print('AML compliance check failed')
            return False

        print(f"User verified successfully: {attestation['id']}")
        return True

    except requests.RequestException as e:
        print(f'Verification error: {e}')
        return False

# Usage
attestation_id = 'att_abc123xyz'
is_verified = verify_user(attestation_id)

if is_verified:
    print('Access granted')
else:
    print('Access denied')
```

### cURL

```bash
# Basic verification
curl https://verifyonce.io/api/attestations/att_abc123xyz/verify

# With formatted output (requires jq)
curl -s https://verifyonce.io/api/attestations/att_abc123xyz/verify | jq '.'

# Check specific fields
curl -s https://verifyonce.io/api/attestations/att_abc123xyz/verify | \
  jq '{valid: .valid, level: .attestation.verificationLevel, aml: .attestation.amlCompliant}'
```

### Rust

```rust
use reqwest;
use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize)]
struct VerificationResponse {
    valid: bool,
    attestation: Option<Attestation>,
    reason: Option<String>,
    error: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Attestation {
    id: String,
    verification_level: String,
    aml_compliant: bool,
    biometric_verified: bool,
    issued_at: String,
    expires_at: String,
}

async fn verify_user(attestation_id: &str) -> Result<bool, Box<dyn std::error::Error>> {
    let url = format!(
        "https://verifyonce.io/api/attestations/{}/verify",
        attestation_id
    );

    let client = reqwest::Client::new();
    let response: VerificationResponse = client
        .get(&url)
        .send()
        .await?
        .json()
        .await?;

    if !response.valid {
        println!("Attestation invalid: {:?}", response.reason.or(response.error));
        return Ok(false);
    }

    if let Some(attestation) = response.attestation {
        // Check verification level
        if attestation.verification_level != "ENHANCED" {
            println!("Requires ENHANCED verification");
            return Ok(false);
        }

        // Check AML compliance
        if !attestation.aml_compliant {
            println!("AML compliance check failed");
            return Ok(false);
        }

        println!("User verified successfully: {}", attestation.id);
        Ok(true)
    } else {
        Ok(false)
    }
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let attestation_id = "att_abc123xyz";
    let is_verified = verify_user(attestation_id).await?;

    if is_verified {
        println!("Access granted");
    } else {
        println!("Access denied");
    }

    Ok(())
}
```

---

## Integration Patterns

### Pattern 1: QR Code Scanning

**Use Case**: In-person or mobile app verification

```javascript
// 1. User scans QR code from VerifyOnce app
// 2. Extract attestation ID from QR data
const qrData = await scanQRCode();
const attestationId = extractAttestationId(qrData);

// 3. Verify attestation
const isValid = await verifyUser(attestationId);

// 4. Grant access
if (isValid) {
  await grantAccess(userId);
}
```

### Pattern 2: Wallet-Based Lookup

**Use Case**: Connect with Solana wallet

```javascript
// 1. User connects Solana wallet
const walletAddress = await connectWallet();

// 2. Look up attestation by wallet address
const attestations = await fetch(
  `https://verifyonce.io/api/attestations?wallet=${walletAddress}`
).then(r => r.json());

// 3. Verify the active attestation
if (attestations.length > 0) {
  const isValid = await verifyUser(attestations[0].id);
}
```

### Pattern 3: OAuth-Style Flow

**Use Case**: Web application integration

```javascript
// 1. Redirect user to VerifyOnce
window.location.href = `https://verifyonce.io/share?returnUrl=${YOUR_CALLBACK_URL}`;

// 2. Receive attestation ID in callback
app.get('/callback', async (req, res) => {
  const { attestationId } = req.query;

  // 3. Verify attestation
  const isValid = await verifyUser(attestationId);

  if (isValid) {
    // Create session
    req.session.verified = true;
    res.redirect('/dashboard');
  }
});
```

---

## Security Best Practices

### 1. Always Verify Server-Side

❌ **Don't**: Trust client-side verification
```javascript
// BAD: Client can manipulate this
if (userClaimsVerified) {
  grantAccess();
}
```

✅ **Do**: Verify on your backend
```javascript
// GOOD: Server verifies with VerifyOnce API
app.post('/access', async (req, res) => {
  const { attestationId } = req.body;
  const isValid = await verifyAttestation(attestationId);
  if (isValid) {
    grantAccess();
  }
});
```

### 2. Check Verification Level

```javascript
const REQUIRED_LEVEL = 'ENHANCED';

if (result.attestation.verificationLevel !== REQUIRED_LEVEL) {
  throw new Error('Insufficient verification level');
}
```

### 3. Verify AML Compliance (if required)

```javascript
if (!result.attestation.amlCompliant) {
  throw new Error('AML compliance check required');
}
```

### 4. Cache Verification Results

```javascript
// Cache for 1 hour to reduce API calls
const cache = new Map();
const CACHE_TTL = 3600000;

async function verifyWithCache(attestationId: string): Promise<boolean> {
  const cached = cache.get(attestationId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.valid;
  }

  const result = await verifyAttestation(attestationId);
  cache.set(attestationId, { valid: result, timestamp: Date.now() });
  return result;
}
```

### 5. Handle Errors Gracefully

```javascript
try {
  const result = await verifyAttestation(attestationId);
  // Handle result
} catch (error) {
  // Log error
  console.error('Verification failed:', error);

  // Fail securely - deny access on error
  return false;
}
```

### 6. Validate Attestation ID Format

```javascript
function isValidAttestationId(id: string): boolean {
  // Attestation IDs start with 'att_' followed by alphanumeric characters
  return /^att_[a-zA-Z0-9]+$/.test(id);
}

if (!isValidAttestationId(attestationId)) {
  throw new Error('Invalid attestation ID format');
}
```

---

## Rate Limiting

**Limits**: 100 requests per minute per IP address

**Headers**:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1698765432
```

**Exceeded Response (429)**:
```json
{
  "error": "Rate limit exceeded",
  "retryAfter": 60
}
```

**Best Practices**:
- Cache verification results
- Implement exponential backoff for retries
- Contact us for higher limits if needed

---

## Testing

### Test Attestation IDs

Use these test attestation IDs in development:

```bash
# Valid attestation (BASIC)
curl https://verifyonce.io/api/attestations/att_test_basic_valid/verify

# Valid attestation (ENHANCED)
curl https://verifyonce.io/api/attestations/att_test_enhanced_valid/verify

# Expired attestation
curl https://verifyonce.io/api/attestations/att_test_expired/verify

# Revoked attestation
curl https://verifyonce.io/api/attestations/att_test_revoked/verify
```

### Test on Devnet

Point to devnet for testing:
```
https://devnet.verifyonce.io/api/attestations/{attestationId}/verify
```

---

## Use Cases

### DeFi Protocols
- Compliant user onboarding
- Institutional investor verification
- High-value transaction gating

### NFT Marketplaces
- Creator verification
- Collector identity verification
- Anti-fraud measures

### P2P Marketplaces
- Buyer/seller trust
- Fraud prevention
- Reputation systems

### Traditional Fintech
- Account opening
- Payment limits
- Regulatory compliance

### Gaming Platforms
- Age verification
- Anti-smurf measures
- Tournament eligibility

---

## Support & Resources

- **Documentation**: https://docs.verifyonce.io
- **API Status**: https://status.verifyonce.io
- **Developer Discord**: https://discord.gg/verifyonce
- **Email Support**: developers@verifyonce.io

### Enterprise Features

Need more? We offer enterprise features:
- Custom verification policies
- Webhook callbacks
- Batch verification API
- Dedicated support
- Custom SLAs

Contact: enterprise@verifyonce.io

---

## Integration Checklist

- [ ] Understand verification levels and choose appropriate level
- [ ] Implement server-side verification
- [ ] Handle all error cases (revoked, expired, invalid)
- [ ] Cache verification results appropriately
- [ ] Respect rate limits
- [ ] Test with test attestation IDs
- [ ] Implement proper error logging
- [ ] Add user-friendly error messages
- [ ] Set up monitoring for verification failures
- [ ] Document your integration internally

---

## Next Steps

1. **Try the API**: Test with example attestation IDs
2. **Integrate**: Add verification to your application
3. **Test**: Use devnet for testing
4. **Go Live**: Switch to mainnet
5. **Monitor**: Track verification success rates

Welcome to the VerifyOnce ecosystem! 🚀

For questions or support, reach out to developers@verifyonce.io
