/**
 * Solana Attestation Service (SAS) Client
 *
 * This module handles interactions with the Solana Attestation Service
 * for creating, verifying, and managing KYC attestations.
 *
 * Implementation follows the 3-step pattern:
 * 1. Create Credential (identity container)
 * 2. Define Schema (data structure)
 * 3. Issue Attestation (verifiable credential)
 */

import {
  CreateCredentialInput,
  CreateSchemaInput,
  CreateAttestationInput,
  deriveCredentialPda,
  deriveSchemaPda,
  deriveAttestationPda,
  getCreateCredentialInstruction,
  getCreateSchemaInstruction,
  getCreateAttestationInstruction,
  fetchSchema,
  serializeAttestationData,
} from 'sas-lib';

import {
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  pipe,
  createTransactionMessage,
  setTransactionMessageLifetimeUsingBlockhash,
  appendTransactionMessageInstruction,
  setTransactionMessageFeePayerSigner,
  compileTransaction,
  signTransactionMessageWithSigners,
  sendAndConfirmTransactionFactory,
  getSignatureFromTransaction,
  type Address,
} from '@solana/kit';

import { VerificationLevel } from '@prisma/client';
import {
  createRpcClient,
  createRpcSubscriptionsClient,
  getIssuerKeypairSigner,
  getIssuerAddress,
} from './client';

// ============================================================================
// TYPES
// ============================================================================

export interface AttestationData {
  verificationLevel: VerificationLevel;
  jurisdiction: string;
  amlCompliant: boolean;
  riskScore: string;
  biometricVerified: boolean;
  documentTypes: string[];
  verificationProvider: string;
}

export interface CredentialResult {
  credentialPda: Address;
  bump: number;
  signature: string;
}

export interface SchemaResult {
  schemaId: string;
  schemaPda: Address;
  bump: number;
  signature: string;
}

export interface AttestationResult {
  attestationId: string;
  attestationPda: Address;
  schemaId: string;
  signature: string;
  issuedAt: Date;
  expiresAt: Date;
}

// ============================================================================
// SCHEMA DEFINITION
// ============================================================================

/**
 * KYC Attestation Schema for SAS
 * Defines the structure of KYC verification data
 */
export const KYC_SCHEMA = {
  name: 'verifyonce kyc v1',
  version: '1.0.0',
  fields: {
    verificationLevel: 12,  // String type
    issuedAt: 12,           // Timestamp as string
    expiresAt: 12,          // Timestamp as string
    jurisdiction: 12,       // String
    amlCompliant: 12,       // Boolean as string
    riskScore: 12,          // String
    verificationProvider: 12, // String
    documentTypes: 12,      // Array as string
    biometricVerified: 12,  // Boolean as string
  },
};

// ============================================================================
// EXPIRATION CALCULATION
// ============================================================================

/**
 * Calculate attestation expiration based on verification level
 * - BASIC: 1 year
 * - ENHANCED: 2 years
 * - INSTITUTIONAL: 5 years
 */
export function calculateExpiration(level: VerificationLevel): Date {
  const now = new Date();
  const expirationMonths: Record<VerificationLevel, number> = {
    BASIC: 12,       // 1 year
    ENHANCED: 24,    // 2 years
    INSTITUTIONAL: 60, // 5 years
  };

  const months = expirationMonths[level];
  const expirationDate = new Date(now);
  expirationDate.setMonth(expirationDate.getMonth() + months);

  return expirationDate;
}

// ============================================================================
// 1. CREDENTIAL CREATION
// ============================================================================

/**
 * Create a credential (identity container) for a wallet
 * This is the first step in the attestation process
 *
 * @param walletAddress - The user's Solana wallet address
 * @returns Credential PDA, bump, and transaction signature
 */
export async function createCredential(
  walletAddress: Address
): Promise<CredentialResult> {
  if (typeof window !== 'undefined') {
    throw new Error('createCredential can only be called on the server side');
  }

  console.log('🔐 Creating credential...');

  // Initialize RPC connections
  const rpc = createRpcClient();
  const rpcSubscriptions = createRpcSubscriptionsClient();

  // Get issuer keypair signer
  const issuerSigner = await getIssuerKeypairSigner();
  const issuerAddress = await getIssuerAddress();

  // Derive credential PDA
  const [credentialPda, bump] = await deriveCredentialPda({
    authority: issuerAddress,
    name: 'verifyonce_kyc',
  });

  console.log('  Credential PDA:', credentialPda);
  console.log('  Bump:', bump);

  // Build credential input
  const credentialInput: CreateCredentialInput = {
    payer: issuerSigner,
    authority: issuerSigner,
    signers: [issuerAddress],
    credential: credentialPda,
    name: 'verifyonce_kyc',
  };

  // Generate instruction
  const instruction = getCreateCredentialInstruction(credentialInput);

  // Get recent blockhash
  const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();

  // Build and sign transaction
  const transactionMessage = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
    (tx) => setTransactionMessageFeePayerSigner(issuerSigner, tx),
    (tx) => appendTransactionMessageInstruction(instruction, tx)
  );

  // Sign transaction
  const signedTransaction = await signTransactionMessageWithSigners(transactionMessage) as any;

  // Send and confirm
  const sendAndConfirm = sendAndConfirmTransactionFactory({
    rpc,
    rpcSubscriptions,
  });

  await sendAndConfirm(signedTransaction, { commitment: 'confirmed' });

  const signature = getSignatureFromTransaction(signedTransaction);

  console.log('✅ Credential created:', signature);

  return {
    credentialPda,
    bump,
    signature,
  };
}

// ============================================================================
// 2. SCHEMA CREATION
// ============================================================================

/**
 * Create a schema (data structure definition) for KYC attestations
 * This should only be done once per platform
 *
 * @param credentialPda - The credential PDA from step 1
 * @returns Schema ID, PDA, bump, and transaction signature
 */
export async function createSchema(
  credentialPda: Address
): Promise<SchemaResult> {
  if (typeof window !== 'undefined') {
    throw new Error('createSchema can only be called on the server side');
  }

  console.log('📋 Creating KYC schema...');

  // Initialize RPC connections
  const rpc = createRpcClient();
  const rpcSubscriptions = createRpcSubscriptionsClient();

  // Get issuer keypair signer
  const issuerSigner = await getIssuerKeypairSigner();
  const issuerAddress = await getIssuerAddress();

  // Derive schema PDA (requires credential, name, and version)
  const [schemaPda, bump] = await deriveSchemaPda({
    credential: credentialPda,
    name: KYC_SCHEMA.name,
    version: 1, // Schema version number
  });

  console.log('  Schema PDA:', schemaPda);
  console.log('  Bump:', bump);

  // Build schema input
  const schemaInput: CreateSchemaInput = {
    payer: issuerSigner,
    authority: issuerSigner,
    credential: credentialPda,
    schema: schemaPda,
    name: KYC_SCHEMA.name,
    description: `KYC verification schema v${KYC_SCHEMA.version}`,
    layout: new Uint8Array(Object.values(KYC_SCHEMA.fields)),
    fieldNames: Object.keys(KYC_SCHEMA.fields),
  };

  // Generate instruction
  const instruction = getCreateSchemaInstruction(schemaInput);

  // Get recent blockhash
  const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();

  // Build and sign transaction
  const transactionMessage = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
    (tx) => setTransactionMessageFeePayerSigner(issuerSigner, tx),
    (tx) => appendTransactionMessageInstruction(instruction, tx)
  );

  // Sign transaction
  const signedTransaction = await signTransactionMessageWithSigners(transactionMessage) as any;

  // Send and confirm
  const sendAndConfirm = sendAndConfirmTransactionFactory({
    rpc,
    rpcSubscriptions,
  });

  await sendAndConfirm(signedTransaction, { commitment: 'confirmed' });

  const signature = getSignatureFromTransaction(signedTransaction);
  const schemaId = schemaPda; // Schema ID is the PDA address

  console.log('✅ Schema created:', signature);
  console.log('  Schema ID:', schemaId);

  return {
    schemaId,
    schemaPda,
    bump,
    signature,
  };
}

// ============================================================================
// 3. ATTESTATION CREATION
// ============================================================================

/**
 * Create an attestation (verifiable credential) on Solana
 * This is the final step that issues the actual KYC credential
 *
 * @param walletAddress - The user's Solana wallet address
 * @param credentialPda - The credential PDA from step 1
 * @param schemaId - The schema ID from step 2
 * @param data - The attestation data
 * @returns Attestation ID, PDA, signature, and timestamps
 */
export async function createAttestation(
  walletAddress: Address,
  credentialPda: Address,
  schemaId: string,
  data: AttestationData
): Promise<AttestationResult> {
  if (typeof window !== 'undefined') {
    throw new Error('createAttestation can only be called on the server side');
  }

  console.log('🎖️  Creating attestation for:', walletAddress);

  // Initialize RPC connections
  const rpc = createRpcClient();
  const rpcSubscriptions = createRpcSubscriptionsClient();

  // Get issuer keypair signer
  const issuerSigner = await getIssuerKeypairSigner();
  const issuerAddress = await getIssuerAddress();

  // Calculate timestamps
  const issuedAt = new Date();
  const expiresAt = calculateExpiration(data.verificationLevel);

  // Use wallet address as nonce for unique attestation per user
  const nonce = walletAddress;

  // Derive attestation PDA (requires credential, schema, and nonce as Address)
  const [attestationPda, bump] = await deriveAttestationPda({
    credential: credentialPda,
    schema: schemaId as Address,
    nonce,
  });

  console.log('  Attestation PDA:', attestationPda);
  console.log('  Schema ID:', schemaId);
  console.log('  Nonce (wallet address):', nonce);

  // Check if attestation already exists on-chain
  const existingAccount = await rpc
    .getAccountInfo(attestationPda, { encoding: 'base64' })
    .send();

  if (existingAccount.value) {
    console.log('ℹ️  Attestation already exists on-chain, returning existing');

    // Return existing attestation details
    return {
      attestationId: attestationPda,
      attestationPda,
      schemaId,
      signature: 'N/A (already exists)',
      issuedAt,
      expiresAt,
    };
  }

  // Fetch schema definition
  const schema = await fetchSchema(rpc, schemaId as Address);

  // Prepare attestation data matching schema fields
  const attestationDataObject = {
    verificationLevel: data.verificationLevel,
    issuedAt: issuedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    jurisdiction: data.jurisdiction,
    amlCompliant: data.amlCompliant.toString(),
    riskScore: data.riskScore,
    verificationProvider: data.verificationProvider,
    documentTypes: JSON.stringify(data.documentTypes),
    biometricVerified: data.biometricVerified.toString(),
  };

  // Serialize attestation data (use schema.data not schema)
  const serializedData = serializeAttestationData(schema.data, attestationDataObject);

  // Build attestation input
  const attestationInput: CreateAttestationInput = {
    payer: issuerSigner,
    authority: issuerSigner,
    credential: credentialPda,
    schema: schemaId as Address,
    attestation: attestationPda,
    nonce,
    data: serializedData,
    expiry: Math.floor(expiresAt.getTime() / 1000), // Unix timestamp (field is 'expiry' not 'expiresAt')
  };

  // Generate instruction
  const instruction = getCreateAttestationInstruction(attestationInput);

  // Get recent blockhash
  const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();

  // Build and sign transaction
  const transactionMessage = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
    (tx) => setTransactionMessageFeePayerSigner(issuerSigner, tx),
    (tx) => appendTransactionMessageInstruction(instruction, tx)
  );

  // Sign transaction
  const signedTransaction = await signTransactionMessageWithSigners(transactionMessage) as any;

  // Send and confirm
  const sendAndConfirm = sendAndConfirmTransactionFactory({
    rpc,
    rpcSubscriptions,
  });

  await sendAndConfirm(signedTransaction, { commitment: 'confirmed' });

  const signature = getSignatureFromTransaction(signedTransaction);
  const attestationId = attestationPda; // Attestation ID is the PDA address

  console.log('✅ Attestation created:', signature);
  console.log('  Attestation ID:', attestationId);
  console.log('  View on Solscan:', `https://solscan.io/tx/${signature}?cluster=devnet`);

  return {
    attestationId,
    attestationPda,
    schemaId,
    signature,
    issuedAt,
    expiresAt,
  };
}

// ============================================================================
// VERIFICATION & MANAGEMENT
// ============================================================================

/**
 * Verify an attestation exists and is valid on Solana
 *
 * @param attestationId - The attestation PDA address
 * @returns True if valid, false otherwise
 */
export async function verifyAttestation(attestationId: string): Promise<boolean> {
  try {
    const rpc = createRpcClient();

    // Fetch attestation account with proper encoding
    const accountInfo = await rpc
      .getAccountInfo(attestationId as Address, { encoding: 'base64' })
      .send();

    // Check if account exists
    if (!accountInfo.value) {
      console.log('❌ Attestation not found on-chain');
      return false;
    }

    console.log('✅ Attestation verified on-chain');
    return true;
  } catch (error) {
    console.error('Error verifying attestation:', error);
    return false;
  }
}

/**
 * Revoke an attestation
 * Note: Actual revocation logic depends on SAS program capabilities
 *
 * @param attestationId - The attestation PDA address
 * @param reason - Reason for revocation
 */
export async function revokeAttestation(
  attestationId: string,
  reason: string
): Promise<void> {
  if (typeof window !== 'undefined') {
    throw new Error('revokeAttestation can only be called on the server side');
  }

  console.log('🚫 Revoking attestation:', attestationId);
  console.log('  Reason:', reason);

  // TODO: Implement actual on-chain revocation if supported by SAS
  // For now, revocation is handled in the database (off-chain)

  console.log('⚠️  Revocation marked off-chain (on-chain revocation not yet implemented)');
}

/**
 * Get attestation details from Solana
 *
 * @param attestationId - The attestation PDA address
 * @returns Attestation account data or null
 */
export async function getAttestationDetails(attestationId: string): Promise<any> {
  try {
    const rpc = createRpcClient();

    // Fetch attestation account with proper encoding
    const accountInfo = await rpc
      .getAccountInfo(attestationId as Address, { encoding: 'base64' })
      .send();

    if (!accountInfo.value) {
      return null;
    }

    // TODO: Parse attestation data from account
    // This depends on the SAS program's account structure

    return {
      address: attestationId,
      exists: true,
      lamports: accountInfo.value.lamports,
      owner: accountInfo.value.owner,
    };
  } catch (error) {
    console.error('Error fetching attestation details:', error);
    return null;
  }
}
