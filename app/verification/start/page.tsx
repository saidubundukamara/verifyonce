'use client';

import { useState, useEffect } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, CheckCircle, Shield, ExternalLink, Loader2 } from 'lucide-react';
import { VerificationLevel } from '@prisma/client';

export default function StartVerificationPage() {
  const { user, authenticated } = usePrivy();
  const router = useRouter();
  const [selectedTier, setSelectedTier] = useState<VerificationLevel>('BASIC');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authenticated) {
      router.push('/');
    }
  }, [authenticated, router]);

  if (!authenticated) {
    return null;
  }

  const tiers = [
    {
      level: 'BASIC' as VerificationLevel,
      name: 'Basic Verification',
      price: 5,
      description: 'Perfect for most services',
      features: [
        'Government ID verification',
        'Automated document check',
        'Valid for 1 year',
        'Quick approval (5-10 min)',
      ],
      badge: 'Most Popular',
    },
    {
      level: 'ENHANCED' as VerificationLevel,
      name: 'Enhanced Verification',
      price: 15,
      description: 'Required for most DeFi platforms',
      features: [
        'Government ID + Biometric',
        'Live selfie verification',
        'Liveness detection',
        'Valid for 2 years',
      ],
      badge: 'Recommended',
    },
    {
      level: 'INSTITUTIONAL' as VerificationLevel,
      name: 'Institutional Verification',
      price: 50,
      description: 'Institution-grade compliance',
      features: [
        'All Enhanced features',
        'Institution-grade verification',
        'Enhanced fraud detection',
        'Valid for 5 years',
      ],
      badge: 'Premium',
    },
  ];

  const selectedTierDetails = tiers.find(t => t.level === selectedTier)!;

  const handleStartVerification = async () => {
    setLoading(true);
    setError(null);

    try {
      // Create Stripe verification session
      const response = await fetch('/api/verifications/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level: selectedTier }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create verification session');
      }

      const result = await response.json();
      const { verificationUrl } = result.data;

      // Redirect to Stripe's hosted verification page
      window.location.href = verificationUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start verification');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Start Verification</h1>
          <p className="text-lg text-gray-600">
            Complete your identity verification with Stripe Identity
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-900 mb-6">
            {error}
          </div>
        )}

        {/* Tier Selection */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Choose Your Verification Level</CardTitle>
            <CardDescription>
              Select the verification tier that matches your needs
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              {tiers.map((tier) => (
                <div
                  key={tier.level}
                  className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                    selectedTier === tier.level
                      ? 'border-indigo-600 bg-indigo-50'
                      : 'border-gray-200 hover:border-indigo-400'
                  }`}
                  onClick={() => setSelectedTier(tier.level)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{tier.name}</h3>
                    <Badge variant={selectedTier === tier.level ? 'default' : 'outline'}>
                      {tier.badge}
                    </Badge>
                  </div>
                  <p className="text-2xl font-bold text-indigo-600 mb-2">${tier.price}</p>
                  <p className="text-sm text-gray-600 mb-3">{tier.description}</p>
                  <ul className="text-sm space-y-1">
                    {tier.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-1">
                        <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <Button
              size="lg"
              className="w-full"
              onClick={handleStartVerification}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Redirecting to Stripe...
                </>
              ) : (
                <>
                  Continue to Identity Verification
                  <ExternalLink className="ml-2 h-5 w-5" />
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* What to Expect */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex gap-3 mb-4">
              <Shield className="h-6 w-6 text-blue-600 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-blue-900 mb-2">What happens next:</h3>
                <ul className="space-y-2 text-sm text-blue-900">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">1.</span>
                    <span>You'll be securely redirected to Stripe's verification page</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">2.</span>
                    <span>Upload your ID and take a selfie (if required)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">3.</span>
                    <span>Verification typically completes in 5-10 minutes</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">4.</span>
                    <span>You'll be redirected back here when complete</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">5.</span>
                    <span>Your Solana attestation will be created automatically</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="bg-white border border-blue-200 rounded-lg p-4 mt-4">
              <p className="text-sm text-gray-700">
                <strong>Privacy & Security:</strong> Your documents are encrypted and securely
                processed by Stripe Identity. VerifyOnce never stores your ID documents.
                Only a cryptographic attestation is created on the Solana blockchain.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
