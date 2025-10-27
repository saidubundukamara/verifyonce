'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, Clock, Lock, ArrowRight, CheckCircle } from 'lucide-react';

/**
 * Mainstream User Onboarding
 *
 * For users who signed up with email, phone, or social login.
 * Uses simplified, non-technical language.
 */
export default function SimpleOnboardingPage() {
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Welcome to VerifyOnce
          </h1>
          <p className="text-xl text-gray-600">
            Verify your identity once, use it everywhere
          </p>
        </div>

        {/* Account Info */}
        <Card className="mb-8 border-2 border-blue-200 bg-blue-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Account Created Successfully
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700">
              Signed in as: <span className="font-semibold">{user?.email?.address || user?.phone?.number || 'User'}</span>
            </p>
          </CardContent>
        </Card>

        {/* How It Works */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>How VerifyOnce Works</CardTitle>
            <CardDescription>Simple, secure, and fast identity verification</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                  <span className="text-indigo-600 font-bold">1</span>
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Upload Your ID</h3>
                  <p className="text-sm text-gray-600">
                    Take a photo of your government-issued ID (driver's license, passport, or national ID)
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                  <span className="text-indigo-600 font-bold">2</span>
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Verify Your Identity</h3>
                  <p className="text-sm text-gray-600">
                    We'll verify your information securely. Takes less than 30 minutes.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                  <span className="text-indigo-600 font-bold">3</span>
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Use Everywhere</h3>
                  <p className="text-sm text-gray-600">
                    Share your verified identity with any service - no need to verify again
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trust & Security */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="text-center">
            <CardHeader>
              <Shield className="h-10 w-10 text-indigo-600 mx-auto mb-2" />
              <CardTitle className="text-lg">Bank-Level Security</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Your data is encrypted and protected to the highest standards
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Clock className="h-10 w-10 text-indigo-600 mx-auto mb-2" />
              <CardTitle className="text-lg">Fast Verification</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Most verifications are completed in under 30 minutes
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Lock className="h-10 w-10 text-indigo-600 mx-auto mb-2" />
              <CardTitle className="text-lg">You Control Your Data</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Choose what to share and with whom. Delete anytime.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Verification Options */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Choose Your Verification Level</CardTitle>
            <CardDescription>
              Start with Basic - you can upgrade later if needed
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="border-2 border-indigo-400 rounded-lg p-4 bg-indigo-50">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Basic Verification</h3>
                  <Badge>Most Popular</Badge>
                </div>
                <p className="text-2xl font-bold text-indigo-600 mb-2">$5</p>
                <ul className="text-sm space-y-1 text-gray-700">
                  <li>✓ Government ID verification</li>
                  <li>✓ Basic identity check</li>
                  <li>✓ Perfect for most services</li>
                  <li>✓ Valid for 1 year</li>
                </ul>
              </div>

              <div className="border-2 border-gray-200 rounded-lg p-4 hover:border-indigo-400 transition-colors cursor-pointer">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Enhanced</h3>
                  <Badge variant="outline">Premium</Badge>
                </div>
                <p className="text-2xl font-bold text-indigo-600 mb-2">$15</p>
                <ul className="text-sm space-y-1 text-gray-600">
                  <li>✓ All Basic features</li>
                  <li>✓ Address verification</li>
                  <li>✓ Photo verification</li>
                  <li>✓ Valid for 2 years</li>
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
            Start Verification
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          <p className="text-sm text-gray-500 mt-4">
            Takes less than 5 minutes to get started
          </p>
        </div>
      </div>
    </div>
  );
}
