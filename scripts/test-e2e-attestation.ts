/**
 * End-to-End Attestation Test
 *
 * This script tests the complete flow from KYC verification to attestation:
 * 1. Simulates a verified user in the database
 * 2. Creates a KYC verification record
 * 3. Approves the verification (triggers attestation)
 * 4. Verifies the attestation was created on-chain
 * 5. Tests attestation verification
 *
 * Run: npx tsx scripts/test-e2e-attestation.ts
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import { PrismaClient, VerificationLevel } from '@prisma/client';
import { AttestationService } from '../lib/services/attestation.service';
import { verifyAttestation } from '../lib/solana/sas-client';
import { type Address } from '@solana/kit';

const prisma = new PrismaClient();

async function testEndToEnd() {
  console.log('\n🧪 Testing End-to-End Verification → Attestation Flow\n');
  console.log('='.repeat(60));

  try {
    // 1. Create or find test user
    console.log('\n📍 Step 1: Setting up test user...\n');

    const testWallet = 'G9j8K7GswFVuvdk9SKyiUp1nXXtmgjpWS9LvJ4gPRcmv';
    const testEmail = 'test-e2e@verifyonce.com';

    let user = await prisma.user.findUnique({
      where: { walletAddress: testWallet },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          privyUserId: `privy-test-${Date.now()}`,
          walletAddress: testWallet,
          email: testEmail,
          authMethod: 'WALLET',
          walletType: 'EXTERNAL',
          isCryptoNative: true,
          personalData: {
            create: {
              fullName: 'Test User',
              dateOfBirth: new Date('1990-01-01'),
              nationality: 'US',
              governmentIdType: 'NATIONAL_ID',
              governmentIdNumber: 'TEST123456789',
              addressCountry: 'US',
              encryptionKeyId: 'test-key-id',
            },
          },
        },
      });
      console.log('✅ Created test user:', user.id);
    } else {
      console.log('✅ Using existing test user:', user.id);
    }

    // 2. Create verification record
    console.log('\n📍 Step 2: Creating verification record...\n');

    const verificationLevel: VerificationLevel = 'BASIC';

    const verification = await prisma.verification.create({
      data: {
        userId: user.id,
        verificationLevel,
        provider: 'STRIPE',
        providerReference: `stripe_test_${Date.now()}`,
        status: 'PENDING',
        amlScreeningPassed: true,
        riskScore: 10,
        riskLevel: 'LOW',
        documentsUploaded: {
          governmentId: true,
          selfie: false,
          proofOfAddress: false,
        },
        retainUntil: new Date(Date.now() + 7 * 365 * 24 * 60 * 60 * 1000),
      },
    });

    console.log('✅ Created verification:', verification.id);
    console.log('  Level:', verification.verificationLevel);
    console.log('  Status:', verification.status);

    // 3. Approve verification (this should trigger attestation creation)
    console.log('\n📍 Step 3: Approving verification...\n');

    await prisma.verification.update({
      where: { id: verification.id },
      data: {
        status: 'APPROVED',
        completedAt: new Date(),
      },
    });

    console.log('✅ Verification approved');

    // 4. Create attestation
    console.log('\n📍 Step 4: Creating attestation on Solana...\n');

    const attestationService = new AttestationService(prisma);
    const result = await attestationService.createAttestationForVerification(
      verification.id
    );

    console.log('✅ Attestation created successfully!');
    console.log('  Attestation ID:', result.attestation.attestationId);
    console.log('  Transaction:', result.attestation.transactionSignature);
    console.log('  Issued At:', result.attestation.issuedAt);
    console.log('  Expires At:', result.attestation.expiresAt);
    console.log('  Solscan URL:', result.solscanUrl);

    // 5. Verify attestation on-chain
    console.log('\n📍 Step 5: Verifying attestation on-chain...\n');

    const isValidOnChain = await verifyAttestation(result.attestation.attestationId);

    if (isValidOnChain) {
      console.log('✅ Attestation verified on-chain!');
    } else {
      console.log('❌ On-chain verification failed');
      throw new Error('Attestation not found on-chain');
    }

    // 6. Test attestation service verification
    console.log('\n📍 Step 6: Testing full attestation verification...\n');

    const verificationResult = await attestationService.verifyAttestation(
      result.attestation.attestationId
    );

    console.log('Verification result:');
    console.log('  Valid:', verificationResult.valid);
    console.log('  On-chain:', verificationResult.onChain);
    if (!verificationResult.valid) {
      console.log('  Reason:', verificationResult.reason);
    }

    if (verificationResult.valid) {
      console.log('✅ Full verification passed!');
    } else {
      throw new Error(`Verification failed: ${verificationResult.reason}`);
    }

    // 7. Test retrieving attestation details
    console.log('\n📍 Step 7: Retrieving attestation details...\n');

    const details = await attestationService.getAttestationDetails(
      result.attestation.attestationId,
      user.id
    );

    console.log('Attestation details:');
    console.log('  Status:', details.status);
    console.log('  Verification Level:', details.verificationLevel);
    console.log('  Jurisdiction:', details.jurisdiction);
    console.log('  AML Compliant:', details.amlCompliant);
    console.log('  Risk Score:', details.riskScore);
    console.log('  Solscan URL:', details.solscanUrl);

    // Success!
    console.log('\n' + '='.repeat(60));
    console.log('\n🎉 End-to-End Test PASSED!\n');
    console.log('Summary:');
    console.log('  • User created/verified');
    console.log('  • KYC verification record created');
    console.log('  • Verification approved');
    console.log('  • Attestation created on Solana');
    console.log('  • On-chain verification successful');
    console.log('  • Full verification passed');
    console.log('  • Attestation details retrieved');
    console.log('');
    console.log('View transaction on Solscan:');
    console.log(result.solscanUrl);
    console.log('');

    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ End-to-End Test FAILED:', error);
    console.error('  Error message:', error.message);
    if (error.stack) {
      console.error('\n  Stack trace:');
      console.error(error.stack);
    }
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run test
testEndToEnd();
