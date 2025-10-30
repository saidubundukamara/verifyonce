/**
 * Initialize Platform Credential and Schema
 *
 * This script creates the platform-wide credential and KYC schema on Solana.
 * These are created once and reused for all attestations.
 *
 * Run: npx tsx scripts/init-platform-credential.ts
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import { createCredential, createSchema, KYC_SCHEMA } from '../lib/solana/sas-client';
import { type Address } from '@solana/kit';
import { getIssuerAddress, createRpcClient } from '../lib/solana/client';
import { deriveCredentialPda, deriveSchemaPda } from 'sas-lib';

async function initializePlatform() {
  console.log('\n🚀 Initializing VerifyOnce Platform Credential & Schema\n');
  console.log('=' .repeat(60));

  try {
    const issuerAddress = await getIssuerAddress();
    const rpc = createRpcClient();
    console.log('Issuer Address:', issuerAddress);

    // Step 1: Derive credential PDA (deterministic)
    console.log('\n📍 Step 1: Getting platform credential...\n');

    const [credentialPda, credentialBump] = await deriveCredentialPda({
      authority: issuerAddress,
      name: 'verifyonce_kyc',
    });

    console.log('Credential PDA:', credentialPda);
    console.log('Bump:', credentialBump);

    // Check if credential already exists on-chain
    console.log('\nChecking if credential exists on-chain...');
    const credentialAccount = await rpc.getAccountInfo(credentialPda, { encoding: 'base64' }).send();

    if (credentialAccount.value) {
      console.log('✅ Credential already exists on-chain (reusing existing)');
    } else {
      // Create new credential
      try {
        console.log('Creating new credential...');
        const credential = await createCredential(issuerAddress);
        console.log('✅ Credential created successfully!');
        console.log('  Signature:', credential.signature);
      } catch (error: any) {
        console.error('❌ Failed to create credential:', error.message);
        throw error;
      }
    }

    // Step 2: Derive schema PDA (deterministic)
    console.log('\n📍 Step 2: Getting platform schema...\n');

    const [schemaPda, schemaBump] = await deriveSchemaPda({
      credential: credentialPda,
      name: KYC_SCHEMA.name,
      version: 1,
    });

    console.log('Schema PDA:', schemaPda);
    console.log('Bump:', schemaBump);

    // Check if schema already exists on-chain
    console.log('\nChecking if schema exists on-chain...');
    const schemaAccount = await rpc.getAccountInfo(schemaPda, { encoding: 'base64' }).send();

    if (schemaAccount.value) {
      console.log('✅ Schema already exists on-chain (reusing existing)');
    } else {
      // Create new schema
      try {
        console.log('Creating new schema...');
        const schema = await createSchema(credentialPda);
        console.log('✅ Schema created successfully!');
        console.log('  Signature:', schema.signature);
      } catch (error: any) {
        console.error('❌ Failed to create schema:', error.message);
        throw error;
      }
    }

    // Print configuration
    console.log('\n' + '=' .repeat(60));
    console.log('\n✅ Platform Initialization Complete!\n');
    console.log('Add these to your .env or config:');
    console.log('');
    console.log(`PLATFORM_CREDENTIAL_PDA=${credentialPda}`);
    console.log(`PLATFORM_CREDENTIAL_BUMP=${credentialBump}`);
    console.log(`PLATFORM_SCHEMA_PDA=${schemaPda}`);
    console.log(`PLATFORM_SCHEMA_BUMP=${schemaBump}`);
    console.log('');
    console.log('These values are deterministic and will always be the same');
    console.log('for this issuer address and schema name/version.');
    console.log('');

    process.exit(0);

  } catch (error: any) {
    console.error('\n❌ Initialization failed:', error);
    console.error('  Error message:', error.message);
    if (error.context?.logs) {
      console.error('  Logs:', error.context.logs);
    }
    process.exit(1);
  }
}

initializePlatform();
