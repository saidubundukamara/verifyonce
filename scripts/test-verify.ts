import { verifyAttestation } from '../lib/solana/sas-client';

async function testVerification() {
  // Test with the attestation we created earlier
  const attestationId = 'BwDX5fwwdv7UjZV6Mz7wn3Kfzrtk7wryhrevbwTrFgcn';

  console.log('🔍 Testing attestation verification...');
  console.log('Attestation ID:', attestationId);
  console.log('');

  const isValid = await verifyAttestation(attestationId);

  console.log('');
  console.log('Result:', isValid ? '✅ VALID' : '❌ INVALID');

  return isValid;
}

testVerification()
  .then((result) => {
    if (result) {
      console.log('\n🎉 Verification test PASSED!');
      process.exit(0);
    } else {
      console.log('\n❌ Verification test FAILED!');
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error('\n❌ Test error:', error.message);
    process.exit(1);
  });
