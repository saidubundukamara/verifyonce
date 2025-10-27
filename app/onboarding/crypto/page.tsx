'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Wallet, Shield, Zap, ArrowRight } from 'lucide-react';

/**
 * Crypto-Native User Onboarding
 *
 * For users who connected with external wallets (Phantom, Solflare, etc.)
 * Shows Web3-aware messaging and features.
 */
export default function CryptoOnboardingPage() {
  const { user, authenticated } = usePrivy();
  const router = useRouter();

  if (!authenticated) {
    router.push('/');
    return null;
  }

  const handleGetStarted = () => {
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <Badge className="mb-4" variant="default">Crypto-Native User</Badge>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Welcome to VerifyOnce
          </h1>
          <p className="text-xl text-gray-600">
            Your Web3-first identity verification platform
          </p>
        </div>

        {/* Wallet Info */}
        <Card className="mb-8 border-2 border-indigo-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-indigo-600" />
              Connected Wallet
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-sm text-gray-600">
                  {user?.wallet?.address?.slice(0, 8)}...{user?.wallet?.address?.slice(-8)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {user?.wallet?.walletClientType === 'privy' ? 'Embedded Wallet' : 'External Wallet'}
                </p>
              </div>
              <Badge variant="outline">Solana</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Shield className="h-10 w-10 text-indigo-600 mb-2" />
              <CardTitle className="text-lg">On-Chain Attestations</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Your KYC credentials are issued as verifiable attestations on Solana
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Zap className="h-10 w-10 text-indigo-600 mb-2" />
              <CardTitle className="text-lg">Reusable Across DeFi</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Use your verification for DEXs, lending protocols, and NFT platforms
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Wallet className="h-10 w-10 text-indigo-600 mb-2" />
              <CardTitle className="text-lg">Self-Custodial</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                You own your data. Share selectively with zero-knowledge proofs
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Verification Levels for Crypto Users */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Choose Your Verification Level</CardTitle>
            <CardDescription>
              Most DeFi platforms require Enhanced verification
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="border-2 border-gray-200 rounded-lg p-4 hover:border-indigo-400 transition-colors cursor-pointer">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Enhanced</h3>
                  <Badge>Recommended</Badge>
                </div>
                <p className="text-2xl font-bold text-indigo-600 mb-2">$15</p>
                <ul className="text-sm space-y-1 text-gray-600">
                  <li>✓ Government ID + Biometric</li>
                  <li>✓ Address verification</li>
                  <li>✓ Required for most DEXs</li>
                  <li>✓ 2-year validity</li>
                </ul>
              </div>

              <div className="border-2 border-gray-200 rounded-lg p-4 hover:border-indigo-400 transition-colors cursor-pointer">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Institutional</h3>
                  <Badge variant="outline">Premium</Badge>
                </div>
                <p className="text-2xl font-bold text-indigo-600 mb-2">$50</p>
                <ul className="text-sm space-y-1 text-gray-600">
                  <li>✓ All Enhanced features</li>
                  <li>✓ Institution-grade compliance</li>
                  <li>✓ Custom attestation schemas</li>
                  <li>✓ 5-year validity</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <div className="text-center">
          <Button
            size="lg"
            className="text-lg px-8"
            onClick={handleGetStarted}
          >
            Get Started
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          <p className="text-sm text-gray-500 mt-4">
            Your wallet is already connected. Start verification in your dashboard.
          </p>
        </div>
      </div>
    </div>
  );
}
