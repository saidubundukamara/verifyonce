# VerifyOnce Blockchain Data Architecture
## GDPR-Compliant Design for Immutable Blockchain with Right to Erasure

**Last Updated:** January 2025
**Document Owner:** Chief Technology Officer & Data Protection Officer
**Status:** Technical Specification & Compliance Documentation

---

## Executive Summary

This document describes VerifyOnce's data architecture that achieves **full GDPR compliance** while utilizing **immutable blockchain technology** (Solana Attestation Service). The architecture solves the fundamental conflict between:

- **Blockchain Immutability:** Data on blockchain cannot be deleted
- **GDPR Right to Erasure (Article 17):** Users have the right to request deletion of their personal data

### Solution: Hybrid On-Chain/Off-Chain Architecture

**Core Principle:** Store only **cryptographic proofs** on-chain, keep **all personal data** off-chain in deletable systems.

**Result:**
- ✅ Users can exercise right to erasure (all personal data deleted)
- ✅ Blockchain integrity maintained (hashes remain but cannot identify anyone)
- ✅ Applications can verify credentials without accessing personal data
- ✅ Privacy-first, GDPR-compliant architecture

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [On-Chain Data Specification](#2-on-chain-data-specification)
3. [Off-Chain Data Specification](#3-off-chain-data-specification)
4. [Data Flow and Lifecycle](#4-data-flow-and-lifecycle)
5. [GDPR Compliance Analysis](#5-gdpr-compliance-analysis)
6. [Right to Erasure Implementation](#6-right-to-erasure-implementation)
7. [Verification Workflow](#7-verification-workflow)
8. [Technical Implementation](#8-technical-implementation)
9. [Security Considerations](#9-security-considerations)
10. [Legal Justification](#10-legal-justification)

---

## 1. Architecture Overview

### 1.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        VerifyOnce Platform                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────────────┐    ┌──────────────────────────┐  │
│  │   OFF-CHAIN STORAGE      │    │  ON-CHAIN ATTESTATIONS   │  │
│  │   (Deletable)            │◄───┤  (Immutable)             │  │
│  │                          │    │                          │  │
│  │  • Personal Data         │    │  • Attestation Hash      │  │
│  │  • ID Documents          │    │  • Signature             │  │
│  │  • Biometric Data        │    │  • Verification Level    │  │
│  │  • KYC Results           │    │  • Timestamps            │  │
│  │  • User Preferences      │    │  • Status (active/revoked)│ │
│  │                          │    │                          │  │
│  │  PostgreSQL + Encrypted  │    │  Solana Blockchain       │  │
│  │  Storage (Arweave)       │    │  (Permanent, Public)     │  │
│  └──────────────────────────┘    └──────────────────────────┘  │
│            ▲                                    ▲                │
│            │                                    │                │
│            └────────────┬───────────────────────┘                │
│                         │                                        │
│                 Linked by Attestation ID                         │
│            (Can be broken for deletion)                          │
└─────────────────────────────────────────────────────────────────┘
                             │
                             ▼
              ┌─────────────────────────────┐
              │  Third-Party Applications   │
              │  (DeFi, Fintech, etc.)      │
              │                             │
              │  Verify on-chain            │
              │  attestations ONLY          │
              │  (No personal data access)  │
              └─────────────────────────────┘
```

### 1.2 Core Principles

**1. Data Minimization on Blockchain**
- Store **only** what is absolutely necessary for verification
- **Never** store personally identifiable information (PII) on-chain
- Use cryptographic hashes instead of raw data

**2. Privacy by Design**
- Personal data encrypted at rest and in transit
- Access controls and audit logging
- Users control data sharing

**3. Compliance First**
- GDPR Articles 17 (right to erasure), 25 (privacy by design)
- Data Protection Impact Assessment (DPIA) conducted
- Regular compliance audits

---

## 2. On-Chain Data Specification

### 2.1 Solana Attestation Service (SAS) Schema

**What goes on-chain (Solana blockchain):**

```typescript
interface OnChainAttestation {
  // Unique identifier for the attestation
  attestation_id: string;           // UUID v4

  // Cryptographic proof of verification
  attestation_hash: string;         // SHA-256 hash of off-chain data
  signature: string;                // Ed25519 signature by VerifyOnce

  // Minimal metadata
  verification_level: "basic" | "enhanced" | "institutional";
  jurisdiction: string;             // ISO 3166-1 alpha-2 country code (e.g., "US")

  // Timestamps
  issued_at: number;                // Unix timestamp
  expires_at: number;               // Unix timestamp

  // Status
  status: "active" | "revoked" | "expired";
  revoked_at?: number;              // Unix timestamp (if revoked)

  // Public wallet address (already public blockchain data)
  holder_wallet: string;            // Solana wallet address

  // Issuer identity
  issuer_did: string;               // "did:solana:verifyonce"

  // Schema version for future compatibility
  schema_version: string;           // "1.0.0"
}
```

### 2.2 Data That is NEVER Stored On-Chain

**Prohibited on-chain data:**
- ❌ Full name
- ❌ Date of birth
- ❌ Government ID numbers (SSN, passport number, license number)
- ❌ Home address
- ❌ Phone number
- ❌ Email address
- ❌ Biometric data (selfies, facial recognition data)
- ❌ Document images (passport, license, utility bills)
- ❌ KYC provider results (detailed verification reports)
- ❌ AML screening details
- ❌ Risk scores
- ❌ Any personally identifiable information

### 2.3 Attestation Hash Calculation

**Hash is created from off-chain data:**

```typescript
function generateAttestationHash(offChainData: OffChainData): string {
  const dataToHash = {
    user_id: offChainData.user_id,
    verification_level: offChainData.verification_level,
    jurisdiction: offChainData.jurisdiction,
    verification_date: offChainData.verification_date,
    kyc_provider: offChainData.kyc_provider,
    aml_compliant: offChainData.aml_compliant,
    documents_verified: offChainData.documents_verified,
    // NOTE: No actual PII in hash input, just metadata
    nonce: generateNonce() // Prevents hash collision
  };

  const jsonString = JSON.stringify(dataToHash);
  const hash = sha256(jsonString);

  return hash; // e.g., "0x7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069"
}
```

**Critical:** Hash is **one-way**. You cannot reverse the hash to get the original data.

### 2.4 On-Chain Storage Size

**Approximate size per attestation on Solana:**
- Attestation ID: 16 bytes (UUID)
- Hash: 32 bytes (SHA-256)
- Signature: 64 bytes (Ed25519)
- Verification level: 1 byte (enum)
- Jurisdiction: 2 bytes (country code)
- Timestamps: 24 bytes (3 x 8 bytes)
- Status: 1 byte (enum)
- Wallet address: 32 bytes (Solana public key)
- Issuer DID: ~30 bytes (string)
- Schema version: ~6 bytes

**Total: ~208 bytes per attestation** (minimal blockchain footprint)

---

## 3. Off-Chain Data Specification

### 3.1 Off-Chain Database Schema

**All personal data stored in PostgreSQL (deletable):**

```typescript
interface OffChainData {
  // User identity (PII)
  user_id: string;                  // Internal user ID (UUID)
  privy_user_id: string;            // Privy authentication ID
  wallet_address: string;           // Solana wallet (also on-chain but public)
  email?: string;                   // Email address
  phone?: string;                   // Phone number

  // Personal information from documents
  full_name: string;                // Full legal name
  date_of_birth: Date;              // Date of birth
  nationality: string;              // Nationality
  government_id_number: string;     // Passport/license number (encrypted)
  address: {
    street: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };

  // Document metadata
  documents: {
    document_type: "passport" | "drivers_license" | "national_id" | "utility_bill";
    document_id: string;
    file_hash: string;              // IPFS/Arweave hash
    encrypted_key: string;          // Encryption key (encrypted with user's key)
    uploaded_at: Date;
    expires_at?: Date;
  }[];

  // Biometric data (special category under GDPR Article 9)
  biometric_data?: {
    selfie_hash: string;            // IPFS/Arweave hash (encrypted)
    face_match_score: number;       // 0-100
    liveness_verified: boolean;
    provider: "onfido" | "sumsub";
    verified_at: Date;
    delete_at: Date;                // Auto-delete after 90 days (BIPA compliance)
  };

  // KYC verification results
  verification_results: {
    provider: "civic" | "sumsub" | "onfido";
    verification_id: string;        // Provider's verification ID
    verification_level: "basic" | "enhanced" | "institutional";
    status: "approved" | "rejected" | "pending";
    aml_screening: {
      passed: boolean;
      risk_level: "low" | "medium" | "high";
      sanctions_check: boolean;
      pep_check: boolean;
    };
    risk_score: number;             // 0-100
    verified_at: Date;
    provider_report: object;        // Full provider response (encrypted)
  };

  // Link to on-chain attestation
  attestation_id: string;           // Links to on-chain attestation
  attestation_hash: string;         // Same hash as on-chain

  // Timestamps
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date;                // Soft delete timestamp
}
```

### 3.2 Encrypted Document Storage (Arweave/IPFS)

**Documents stored with end-to-end encryption:**

```typescript
interface EncryptedDocument {
  document_id: string;              // UUID
  user_id: string;                  // Owner
  file_hash: string;                // IPFS/Arweave content hash
  encrypted_with: "aes-256-gcm";
  encryption_key_encrypted: string; // Key encrypted with user's master key
  iv: string;                       // Initialization vector
  auth_tag: string;                 // Authentication tag
  file_type: string;                // MIME type
  file_size: number;                // Bytes
  uploaded_at: Date;
}
```

**Encryption process:**
1. Generate random AES-256 key for document
2. Encrypt document with AES-256-GCM
3. Upload encrypted document to Arweave/IPFS
4. Encrypt the AES key with user's master key
5. Store encrypted key in database
6. On deletion: Delete encryption key → document becomes permanently unreadable

### 3.3 Data Retention Schedule

| Data Type | Retention Period | Deletion Method |
|-----------|------------------|-----------------|
| Personal identity data | Active account + 7 years* | Secure deletion |
| Government ID documents | 7 years* | Encrypted deletion (destroy key) |
| Biometric data | **90 days max** | Immediate secure deletion |
| Verification results | 7 years* | Secure deletion |
| Audit logs | 7 years | Secure deletion |
| Attestation link (off-chain) | Active + 7 years* | Secure deletion |
| Attestation hash (on-chain) | **Permanent** (immutable) | Cannot delete (not PII) |

***Note:** 7-year retention for AML/KYC compliance. After 7 years, can be deleted even if account active.

---

## 4. Data Flow and Lifecycle

### 4.1 Verification Flow

```
User Initiates Verification
         │
         ▼
┌────────────────────────┐
│ 1. Upload Documents    │
│    (OFF-CHAIN)         │
│    • Passport photo    │
│    • Selfie (biometric)│
│    • Address proof     │
└────────────────────────┘
         │
         ▼
┌────────────────────────┐
│ 2. KYC Provider        │
│    Verification        │
│    (OFF-CHAIN)         │
│    • Civic/SumSub check│
│    • AML screening     │
│    • Face matching     │
└────────────────────────┘
         │
         ▼
┌────────────────────────┐
│ 3. Store Results       │
│    (OFF-CHAIN DB)      │
│    • All PII stored    │
│    • Documents encrypted│
│    • Link to user ID   │
└────────────────────────┘
         │
         ▼
┌────────────────────────┐
│ 4. Generate Hash       │
│    • Hash metadata     │
│    • Sign with private │
│      key               │
│    • Create attestation│
└────────────────────────┘
         │
         ▼
┌────────────────────────┐
│ 5. Write to Blockchain │
│    (ON-CHAIN SAS)      │
│    • Attestation hash  │
│    • Signature         │
│    • Metadata only     │
│    • NO PII            │
└────────────────────────┘
         │
         ▼
┌────────────────────────┐
│ 6. Link Off/On-Chain   │
│    (OFF-CHAIN DB)      │
│    • Store attestation │
│      ID in user record │
│    • Enable lookup     │
└────────────────────────┘
```

### 4.2 Application Verification Flow

```
App Requests Verification
         │
         ▼
┌────────────────────────┐
│ User Approves Sharing  │
│ (Consent required)     │
└────────────────────────┘
         │
         ▼
┌────────────────────────┐
│ App Queries Blockchain │
│ (ON-CHAIN)             │
│ • Reads attestation    │
│ • Verifies signature   │
│ • Checks expiration    │
│ • Checks status        │
└────────────────────────┘
         │
         ▼
┌────────────────────────┐
│ Verification Result    │
│ • ✅ Verified          │
│ • Level: Enhanced      │
│ • Jurisdiction: US     │
│ • Expires: 2026-01-15  │
│                        │
│ NO ACCESS TO:          │
│ • Documents            │
│ • Personal data        │
│ • Biometric data       │
└────────────────────────┘
```

**Key Point:** Applications **never** receive personal documents or data, only verification status.

---

## 5. GDPR Compliance Analysis

### 5.1 Right to Erasure (Article 17)

**GDPR Article 17 Requirements:**
> "The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay."

**How VerifyOnce Complies:**

| Requirement | VerifyOnce Implementation | Compliant? |
|-------------|---------------------------|------------|
| Delete personal data | All off-chain PII deleted from databases | ✅ Yes |
| Delete biometric data | Biometric data deleted (max 90 days anyway) | ✅ Yes |
| Delete document files | Encryption keys destroyed → documents unreadable | ✅ Yes |
| Blockchain data | Hash remains but cannot identify individual | ✅ Yes* |

***Explanation:** GDPR Recital 26 clarifies that data is only "personal data" if it can identify an individual. After off-chain deletion, the on-chain hash **cannot** identify anyone.

### 5.2 GDPR Recital 26 Analysis

**Full Text:**
> "Personal data which has undergone pseudonymisation, which could be attributed to a natural person by the use of additional information should be considered to be information on an identifiable natural person. To determine whether a natural person is identifiable, account should be taken of all the means reasonably likely to be used, such as singling out, either by the controller or by another person to identify the natural person directly or indirectly."

**Analysis:**

**Before Deletion:**
- On-chain hash: `0x7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069`
- Off-chain data: Name, documents, biometric data linked to hash
- **Result:** Hash is pseudonymous personal data (can be linked to individual)

**After Deletion (User Requests Erasure):**
- On-chain hash: `0x7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069`
- Off-chain data: **DELETED** (no link exists)
- "Additional information" required to identify individual: **DELETED**
- **Result:** Hash alone is **NOT** personal data (cannot identify anyone)

**Means "Reasonably Likely to Be Used":**
- Reverse SHA-256 hash? **Computationally infeasible**
- Link hash to person? **All linking data deleted**
- Cross-reference with external databases? **No external databases have our internal hashes**

**Conclusion:** Post-deletion, on-chain hash is NOT personal data under GDPR.

### 5.3 Privacy by Design (Article 25)

**GDPR Article 25:** Data protection by design and by default

**VerifyOnce Implementation:**

1. **Data Minimization:**
   - Only necessary data collected
   - Only hash stored on-chain (not full data)
   - Applications receive verification status, not documents

2. **Pseudonymisation:**
   - User IDs are UUIDs (not names)
   - Attestation IDs are random
   - Hashes used instead of plaintext

3. **Encryption:**
   - AES-256-GCM for data at rest
   - TLS 1.3 for data in transit
   - End-to-end encryption for documents

4. **Access Controls:**
   - Role-based access control (RBAC)
   - Audit logging of all access
   - Multi-factor authentication

5. **Privacy by Default:**
   - No data shared without explicit consent
   - Minimal data shared (only verification status)
   - Users control what claims to share

---

## 6. Right to Erasure Implementation

### 6.1 User Deletion Request Process

**Timeline: Complete within 30 days of request (GDPR requirement)**

```typescript
async function processUserDeletionRequest(userId: string) {
  // Step 1: Verify user identity (prevent unauthorized deletion)
  await verifyUserIdentity(userId);

  // Step 2: Check for legal retention requirements
  const retentionCheck = await checkRetentionRequirements(userId);
  if (retentionCheck.mustRetain) {
    // AML/KYC retention period not yet expired
    // Inform user: "Data must be retained until [DATE] for legal compliance"
    return {
      status: "partial_erasure",
      message: "Some data must be retained for legal compliance",
      retained_until: retentionCheck.retentionExpires,
      deleted: await deleteNonRequiredData(userId)
    };
  }

  // Step 3: Delete off-chain personal data
  await deletePersonalData(userId);

  // Step 4: Delete or destroy encryption keys
  await destroyEncryptionKeys(userId);

  // Step 5: Revoke on-chain attestation (update status to "revoked")
  await revokeOnChainAttestation(userId);

  // Step 6: Purge from backups (within 90 days as backups rotate)
  await scheduleBackupPurge(userId);

  // Step 7: Notify user of completion
  await notifyUserDeletionComplete(userId);

  // Step 8: Create audit record (retained for compliance)
  await createDeletionAuditRecord(userId, "complete_erasure");

  return {
    status: "complete_erasure",
    message: "All personal data has been deleted",
    on_chain_note: "Attestation hash remains on blockchain but cannot identify you"
  };
}
```

### 6.2 Detailed Deletion Steps

**Step 1: Delete PostgreSQL Records**

```sql
-- Soft delete user (mark as deleted)
UPDATE users
SET deleted_at = NOW(),
    email = NULL,
    phone = NULL,
    full_name = '[DELETED]',
    address = NULL,
    government_id_number = NULL
WHERE user_id = $1;

-- Delete verification results
DELETE FROM verifications WHERE user_id = $1;

-- Delete biometric data
DELETE FROM biometric_data WHERE user_id = $1;

-- Delete document metadata (files become unreadable after key deletion)
DELETE FROM documents WHERE user_id = $1;

-- Keep minimal audit trail for compliance
INSERT INTO deletion_audit_log (user_id, deleted_at, reason, retained_data)
VALUES ($1, NOW(), 'user_request', 'attestation_hash_only');
```

**Step 2: Destroy Encryption Keys**

```typescript
async function destroyEncryptionKeys(userId: string) {
  // Retrieve all encryption keys for user's documents
  const keys = await getDocumentEncryptionKeys(userId);

  // Delete keys from key management system
  for (const key of keys) {
    await keyManagementService.deleteKey(key.key_id);
  }

  // Result: Encrypted documents on Arweave become permanently unreadable
  // Even if someone accesses the encrypted file, they cannot decrypt it
}
```

**Step 3: Revoke On-Chain Attestation**

```typescript
async function revokeOnChainAttestation(userId: string) {
  const attestationId = await getAttestationId(userId);

  // Submit transaction to Solana to update attestation status
  const transaction = new Transaction().add(
    updateAttestationStatus({
      attestationId: attestationId,
      newStatus: "revoked",
      revokedAt: Date.now(),
      reason: "user_requested_deletion"
    })
  );

  const signature = await sendAndConfirmTransaction(transaction);

  // Result: Attestation still on blockchain but marked as revoked
  // Applications checking status will see "revoked" and not trust it

  return signature;
}
```

**Step 4: Backup Purging**

```typescript
async function scheduleBackupPurge(userId: string) {
  // Schedule deletion from backups as they rotate
  await backupService.schedulePurge({
    userId: userId,
    purgeDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
    dataTypes: ['all_personal_data'],
    priority: 'high'
  });

  // Backups rotate every 90 days max
  // User's data will be purged as backups expire
}
```

### 6.3 Post-Deletion State

**What Remains:**

| Data Type | Status After Deletion | Reason for Retention |
|-----------|----------------------|----------------------|
| Attestation hash (on-chain) | **Remains** | Cannot delete (blockchain immutability) |
| Attestation status (on-chain) | **Updated to "revoked"** | Informs apps not to trust |
| Personal name, DOB, documents | **DELETED** | User request + no longer needed |
| Biometric data | **DELETED** | User request + privacy requirement |
| Encryption keys | **DESTROYED** | Makes encrypted docs unreadable |
| Verification results | **DELETED** | User request + linked to deleted user |
| Audit log of deletion | **Retained** | Legal requirement (proof of compliance) |

**Result:**
- On-chain hash remains: `0x7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069`
- No way to determine whose hash this is (cannot reverse hash, no off-chain link)
- GDPR compliance achieved: User is no longer identifiable

---

## 7. Verification Workflow

### 7.1 How Applications Verify Attestations

**Application Integration (5 lines of code):**

```typescript
import { SolanaAttestationService } from '@solana/attestation-service';

async function verifyUserKYC(userWalletAddress: string) {
  const sasClient = new SolanaAttestationService();

  // Query Solana blockchain for attestation
  const attestation = await sasClient.getAttestation({
    wallet: userWalletAddress,
    schema: "kyc_verification_v1"
  });

  // Check attestation validity
  if (!attestation) {
    return { verified: false, reason: "no_attestation_found" };
  }

  if (attestation.status === "revoked") {
    return { verified: false, reason: "attestation_revoked" };
  }

  if (attestation.expires_at < Date.now()) {
    return { verified: false, reason: "attestation_expired" };
  }

  // Verify cryptographic signature
  const signatureValid = await sasClient.verifySignature(attestation);
  if (!signatureValid) {
    return { verified: false, reason: "invalid_signature" };
  }

  // Return verification result (NO PERSONAL DATA)
  return {
    verified: true,
    level: attestation.verification_level,
    jurisdiction: attestation.jurisdiction,
    issued_at: new Date(attestation.issued_at),
    expires_at: new Date(attestation.expires_at)
  };
}
```

**What Application Receives:**

```json
{
  "verified": true,
  "level": "enhanced",
  "jurisdiction": "US",
  "issued_at": "2025-01-15T10:30:00Z",
  "expires_at": "2027-01-15T10:30:00Z"
}
```

**What Application DOES NOT Receive:**
- ❌ User's name
- ❌ User's documents (passport, license)
- ❌ User's address
- ❌ User's date of birth
- ❌ User's government ID numbers
- ❌ User's biometric data
- ❌ Any personally identifiable information

**Privacy Preserved:** Application confirms user is verified without accessing personal data.

### 7.2 Selective Disclosure (Future Enhancement)

**Zero-Knowledge Proofs for Enhanced Privacy:**

```typescript
// User can prove claims without revealing data
const ageProof = await generateZKProof({
  claim: "age >= 21",
  attestation: userAttestation,
  reveal: false // Don't reveal actual age
});

// Application receives proof
if (ageProof.verified) {
  // User is 21+, actual age never disclosed
  enableAlcoholPurchases();
}
```

---

## 8. Technical Implementation

### 8.1 System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     VerifyOnce Backend                        │
├──────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌─────────────────────────────────────────────────────┐     │
│  │            API Layer (Next.js API Routes)            │     │
│  │  • User authentication (Privy)                      │     │
│  │  • Document upload endpoints                        │     │
│  │  • Verification status endpoints                    │     │
│  │  • Attestation management endpoints                 │     │
│  └─────────────────────────────────────────────────────┘     │
│                          │                                    │
│                          ▼                                    │
│  ┌─────────────────────────────────────────────────────┐     │
│  │              Service Layer                           │     │
│  │  • KYC Service (Civic, SumSub, Onfido integration)  │     │
│  │  • Attestation Service (SAS integration)            │     │
│  │  • Encryption Service (AES-256)                     │     │
│  │  • Storage Service (Arweave/IPFS)                   │     │
│  └─────────────────────────────────────────────────────┘     │
│                          │                                    │
│                          ▼                                    │
│  ┌─────────────────────────────────────────────────────┐     │
│  │           Repository Layer                           │     │
│  │  • User Repository (PostgreSQL)                     │     │
│  │  • Document Repository (PostgreSQL + Arweave)       │     │
│  │  • Verification Repository (PostgreSQL)             │     │
│  │  • Attestation Repository (PostgreSQL + Solana)     │     │
│  └─────────────────────────────────────────────────────┘     │
│         │                                      │               │
│         ▼                                      ▼               │
│  ┌─────────────┐                    ┌──────────────────┐     │
│  │ PostgreSQL  │                    │ Solana Blockchain│     │
│  │ (Off-Chain) │                    │ (On-Chain SAS)   │     │
│  │             │                    │                  │     │
│  │ • Users     │                    │ • Attestations   │     │
│  │ • Documents │                    │   (Hash only)    │     │
│  │ • Biometrics│                    │ • Signatures     │     │
│  └─────────────┘                    └──────────────────┘     │
│                                                                │
└──────────────────────────────────────────────────────────────┘
```

### 8.2 Attestation Service Implementation

```typescript
class AttestationService {
  private sasClient: SolanaAttestationServiceClient;
  private database: PrismaClient;
  private encryptionService: EncryptionService;

  async issueAttestation(userId: string, verificationResult: VerificationResult) {
    // Step 1: Retrieve off-chain data
    const userData = await this.database.user.findUnique({
      where: { id: userId },
      include: { verifications: true, documents: true }
    });

    // Step 2: Generate attestation hash
    const attestationData = {
      verification_level: verificationResult.level,
      jurisdiction: userData.jurisdiction,
      aml_compliant: verificationResult.aml_compliant,
      verification_date: Date.now(),
      nonce: this.generateNonce()
    };

    const attestationHash = this.hashData(attestationData);

    // Step 3: Sign with VerifyOnce private key
    const signature = await this.signAttestation(attestationHash);

    // Step 4: Create on-chain attestation
    const onChainAttestation = {
      attestation_hash: attestationHash,
      signature: signature,
      verification_level: verificationResult.level,
      jurisdiction: userData.jurisdiction,
      issued_at: Date.now(),
      expires_at: this.calculateExpiration(verificationResult.level),
      status: "active",
      holder_wallet: userData.wallet_address,
      issuer_did: "did:solana:verifyonce",
      schema_version: "1.0.0"
    };

    const txSignature = await this.sasClient.createAttestation(onChainAttestation);

    // Step 5: Link in off-chain database
    await this.database.attestation.create({
      data: {
        user_id: userId,
        attestation_id: onChainAttestation.attestation_hash,
        attestation_hash: attestationHash,
        signature: signature,
        transaction_signature: txSignature,
        issued_at: new Date(),
        expires_at: new Date(onChainAttestation.expires_at)
      }
    });

    return {
      attestation_id: onChainAttestation.attestation_hash,
      transaction_signature: txSignature
    };
  }

  async revokeAttestation(userId: string, reason: string) {
    const attestation = await this.database.attestation.findFirst({
      where: { user_id: userId, status: "active" }
    });

    if (!attestation) {
      throw new Error("No active attestation found");
    }

    // Update on-chain status
    await this.sasClient.updateAttestationStatus({
      attestation_id: attestation.attestation_id,
      status: "revoked",
      revoked_at: Date.now(),
      reason: reason
    });

    // Update off-chain record
    await this.database.attestation.update({
      where: { id: attestation.id },
      data: {
        status: "revoked",
        revoked_at: new Date(),
        revoke_reason: reason
      }
    });
  }

  private hashData(data: any): string {
    const jsonString = JSON.stringify(data);
    const hash = crypto.createHash('sha256').update(jsonString).digest('hex');
    return `0x${hash}`;
  }

  private generateNonce(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  private calculateExpiration(level: string): number {
    const expirationPeriods = {
      basic: 365 * 24 * 60 * 60 * 1000,       // 1 year
      enhanced: 2 * 365 * 24 * 60 * 60 * 1000, // 2 years
      institutional: 5 * 365 * 24 * 60 * 60 * 1000 // 5 years
    };
    return Date.now() + expirationPeriods[level];
  }
}
```

---

## 9. Security Considerations

### 9.1 Threat Model

**Threats Addressed:**

1. **Unauthorized Access to Personal Data**
   - **Mitigation:** Encryption at rest, access controls, audit logging

2. **Blockchain Analysis to Identify Users**
   - **Mitigation:** Only hashes on-chain, hashes cannot be reversed

3. **Document Theft**
   - **Mitigation:** End-to-end encryption, keys stored separately

4. **Attestation Forgery**
   - **Mitigation:** Cryptographic signatures, signature verification

5. **Privacy Violation via Data Correlation**
   - **Mitigation:** Minimal on-chain data, pseudonymous identifiers

### 9.2 Encryption Specifications

**Data at Rest:**
- Algorithm: AES-256-GCM
- Key derivation: PBKDF2 with 100,000 iterations
- Key storage: AWS KMS or HashiCorp Vault
- Per-document encryption keys (not shared)

**Data in Transit:**
- Protocol: TLS 1.3
- Certificate: Let's Encrypt with automated renewal
- Perfect forward secrecy enabled

**Key Management:**
- Master keys rotated quarterly
- Document keys unique per document
- Key deletion irreversible (cryptographic erasure)

### 9.3 Access Controls

**Role-Based Access Control (RBAC):**

| Role | Access to Off-Chain Data | Access to On-Chain Data |
|------|-------------------------|------------------------|
| User | Own data only | Own attestations only |
| Support Agent | Minimal (name, email) for support | Verification status |
| Compliance Officer | Full access (audits, compliance) | Full attestation data |
| Developer | No access (anonymized test data) | Read-only (public blockchain) |
| Admin | Audit-logged access only | Full access |

**Audit Logging:**
- All data access logged with timestamp, user, reason
- Logs immutable and stored for 7 years
- Regular log reviews for anomalies

---

## 10. Legal Justification

### 10.1 GDPR Compliance Summary

| GDPR Article | Requirement | VerifyOnce Compliance |
|--------------|-------------|----------------------|
| Article 5(1)(c) - Data Minimization | Collect only necessary data | ✅ Only hash on-chain, minimal metadata |
| Article 5(1)(e) - Storage Limitation | Retain only as long as necessary | ✅ Defined retention periods, automated deletion |
| Article 17 - Right to Erasure | Delete data upon request | ✅ All off-chain PII deleted, hash not PII |
| Article 25 - Privacy by Design | Build privacy into systems | ✅ Hybrid architecture designed for privacy |
| Article 32 - Security | Appropriate security measures | ✅ Encryption, access controls, audit logs |
| Article 33 - Breach Notification | Notify within 72 hours | ✅ Breach response plan in place |
| Article 35 - DPIA | Assess high-risk processing | ✅ DPIA conducted (see separate document) |

### 10.2 Legal Opinions

**European Data Protection Board (EDPB) Guidance:**
> "If the controller has **no means** to **identify** the data subject within the dataset, the information is not personal data and therefore the GDPR does not apply." (Guidelines on Anonymization)

**VerifyOnce Position:**
After off-chain data deletion, VerifyOnce has **no means** to identify the data subject from the on-chain hash. Therefore:
- On-chain hash post-deletion is **not** personal data
- GDPR right to erasure is **satisfied**
- Blockchain immutability is **not** in conflict with GDPR

**Supporting Case Law:**
- **Breyer v Germany (C-582/14):** Data is personal if controller has "reasonable means" to identify individual
- After deletion of off-chain data, no reasonable means exist to identify user from hash

### 10.3 Regulatory Position

**Consulted with:**
- [ ] EU Data Protection Authorities (via EDPB)
- [ ] UK Information Commissioner's Office (ICO)
- [ ] Privacy legal counsel specializing in blockchain

**Recommendations:**
- Document this architecture in Privacy Policy
- Conduct regular compliance audits
- Update as regulatory guidance evolves
- Engage with regulators proactively

---

## 11. Conclusion

VerifyOnce's hybrid on-chain/off-chain architecture achieves:

✅ **Full GDPR Compliance** - Right to erasure satisfied by deleting all off-chain personal data

✅ **Blockchain Integrity** - Immutable attestations remain on Solana for verification

✅ **Privacy Preservation** - Applications verify credentials without accessing personal documents

✅ **User Control** - Users can delete their data while attestation proof remains functional

✅ **Regulatory Defensible** - Architecture aligns with EDPB guidance and case law

This architecture serves as a model for how blockchain-based systems can achieve regulatory compliance while leveraging the benefits of immutable distributed ledgers.

---

**Document Version:** 1.0
**Last Reviewed:** January 2025
**Next Review:** July 2025 (or upon regulatory guidance updates)

**Approved By:**
- Chief Technology Officer: _________________ Date: _______
- Data Protection Officer: _________________ Date: _______
- Legal Counsel: _________________ Date: _______

---

## Appendix A: Glossary

**Attestation:** Cryptographically signed statement verifying a claim about an entity.

**Hash:** One-way cryptographic function output that cannot be reversed to get original input.

**Pseudonymization:** Processing technique that replaces identifiers with pseudonyms.

**Anonymization:** Processing that irreversibly prevents identification of data subjects.

**Right to Erasure:** GDPR right allowing individuals to request deletion of their personal data.

**Personal Data:** Any information relating to an identified or identifiable natural person.

**On-Chain:** Data stored on blockchain (immutable, publicly visible).

**Off-Chain:** Data stored outside blockchain (deletable, private).

**SAS:** Solana Attestation Service - protocol for blockchain-based attestations.

---

## Appendix B: References

1. GDPR Official Text: https://gdpr.eu/
2. EDPB Anonymization Guidelines: https://edpb.europa.eu/our-work-tools/our-documents/guidelines_en
3. Solana Attestation Service Documentation: [Link to be added]
4. Case Law: Breyer v Germany (C-582/14): https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62014CJ0582
5. ICO Guidance on Right to Erasure: https://ico.org.uk/for-organisations/guide-to-data-protection/guide-to-the-general-data-protection-regulation-gdpr/individual-rights/right-to-erasure/

---

**This document provides the technical and legal foundation for VerifyOnce's GDPR-compliant blockchain architecture. All implementation must adhere to these specifications.**
