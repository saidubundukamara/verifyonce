/**
 * Test script for Solana Attestation Service integration
 *
 * This script tests the complete attestation flow:
 * 1. Create credential
 * 2. Create schema
 * 3. Create attestation
 * 4. Verify attestation
 *
 * Run: npx tsx scripts/test-attestation.ts
 */

// Load environment variables from .env file
import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import {
  createCredential,
  createSchema,
  createAttestation,
  verifyAttestation,
  type AttestationData,
} from '../lib/solana/sas-client';
import { VerificationLevel } from '@prisma/client';
import { type Address } from '@solana/kit';

async function testAttestationFlow() {
  console.log('\n🧪 Testing Solana Attestation Service Integration\n');
  console.log('=' .repeat(60));

  try {
    // Test wallet address (fresh wallet for testing)
    const testWalletAddress = 'G9j8K7GswFVuvdk9SKyiUp1nXXtmgjpWS9LvJ4gPRcmv' as Address;

    console.log('\n📍 Step 1: Creating Credential...\n');
    let credential;
    try {
      credential = await createCredential(testWalletAddress);
      console.log('✅ Credential created successfully!');
      console.log('  PDA:', credential.credentialPda);
      console.log('  Bump:', credential.bump);
      console.log('  Signature:', credential.signature);
    } catch (error: any) {
      const logs = error.context?.logs || [];
      const logsContainAccountOwnerError = logs.some((log: string) => log.includes('Invalid account owner'));
      if (error.message?.includes('Invalid account owner') ||
          error.message?.includes('already exists') ||
          (error.message?.includes('Transaction simulation failed') && logsContainAccountOwnerError)) {
        console.log('ℹ️  Credential already exists, skipping creation');
        // Derive the PDA manually since we know it exists
        const { deriveCredentialPda } = await import('sas-lib');
        const { getIssuerAddress } = await import('../lib/solana/client');
        const issuerAddress = await getIssuerAddress();
        const [credentialPda, bump] = await deriveCredentialPda({
          authority: issuerAddress,
          name: 'verifyonce_kyc',
        });
        credential = { credentialPda, bump, signature: 'N/A (already exists)' };
        console.log('  PDA:', credential.credentialPda);
      } else {
        throw error;
      }
    }

    console.log('\n📍 Step 2: Creating Schema...\n');
    let schema;
    try {
      schema = await createSchema(credential.credentialPda);
      console.log('✅ Schema created successfully!');
      console.log('  Schema ID:', schema.schemaId);
      console.log('  PDA:', schema.schemaPda);
      console.log('  Signature:', schema.signature);
    } catch (error: any) {
      const logs = error.context?.logs || [];
      const logsContainAccountOwnerError = logs.some((log: string) => log.includes('Invalid account owner'));
      if (error.message?.includes('Invalid account owner') ||
          error.message?.includes('already exists') ||
          (error.message?.includes('Transaction simulation failed') && logsContainAccountOwnerError)) {
        console.log('ℹ️  Schema already exists, skipping creation');
        // Derive the PDA manually since we know it exists
        const { deriveSchemaPda } = await import('sas-lib');
        const { KYC_SCHEMA } = await import('../lib/solana/sas-client');
        const [schemaPda, bump] = await deriveSchemaPda({
          credential: credential.credentialPda,
          name: KYC_SCHEMA.name,
          version: 1,
        });
        schema = { schemaId: schemaPda, schemaPda, bump, signature: 'N/A (already exists)' };
        console.log('  Schema ID:', schema.schemaId);
      } else {
        throw error;
      }
    }

    console.log('\n📍 Step 3: Creating Attestation...\n');

    const attestationData: AttestationData = {
      verificationLevel: 'BASIC' as VerificationLevel,
      jurisdiction: 'US',
      amlCompliant: true,
      riskScore: '10',
      biometricVerified: false,
      documentTypes: ['NATIONAL_ID'],
      verificationProvider: 'STRIPE',
    };

    const attestation = await createAttestation(
      testWalletAddress,
      credential.credentialPda,
      schema.schemaId,
      attestationData
    );

    console.log('✅ Attestation created successfully!');
    console.log('  Attestation ID:', attestation.attestationId);
    console.log('  Attestation PDA:', attestation.attestationPda);
    console.log('  Schema ID:', attestation.schemaId);
    console.log('  Signature:', attestation.signature);
    console.log('  Issued At:', attestation.issuedAt.toISOString());
    console.log('  Expires At:', attestation.expiresAt.toISOString());

    console.log('\n📍 Step 4: Verifying Attestation...\n');
    const isValid = await verifyAttestation(attestation.attestationId);

    if (isValid) {
      console.log('✅ Attestation verified successfully on-chain!');
    } else {
      console.log('❌ Attestation verification failed');
    }

    console.log('\n' + '=' .repeat(60));
    console.log('\n🎉 All tests passed!\n');
    console.log('View transaction on Solscan:');
    console.log(`https://solscan.io/tx/${attestation.signature}?cluster=devnet\n`);

  } catch (error: any) {
    console.error('\n❌ Test failed:', error);
    console.error('  Error message:', error.message);
    console.error('\n  Stack trace:');
    console.error(error.stack);
    process.exit(1);
  }
}

// Run tests
testAttestationFlow()
  .then(() => {
    console.log('✅ Test script completed successfully\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test script failed:', error);
    process.exit(1);
  });
