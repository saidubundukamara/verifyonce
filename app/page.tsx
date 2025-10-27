'use client';

import { usePrivy } from '@privy-io/react-auth';
import LoginButton from '@/components/auth/LoginButton';
import UserProfile from '@/components/auth/UserProfile';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, Repeat, Globe } from 'lucide-react';

export default function Home() {
  const { authenticated, ready } = usePrivy();

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-4">
            Verify<span className="text-indigo-600">Once</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 mb-2">
            Universal Identity Verification
          </p>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            Verify once, use everywhere. Reusable identity attestations for Web3 and beyond.
          </p>
        </div>

        {/* Authentication Section */}
        <div className="flex justify-center mb-16">
          {ready && !authenticated ? (
            <LoginButton />
          ) : authenticated ? (
            <UserProfile />
          ) : (
            <div className="animate-pulse text-gray-600">Loading...</div>
          )}
        </div>

        {/* Features Section */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto mt-20">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Shield className="h-12 w-12 text-indigo-600 mb-2" />
              <CardTitle>Secure & Private</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-base">
                Your identity data is encrypted and stored securely on the blockchain. You control who sees what.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Repeat className="h-12 w-12 text-indigo-600 mb-2" />
              <CardTitle>Reusable Credentials</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-base">
                Verify your identity once and use it across multiple platforms without repeating the process.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Globe className="h-12 w-12 text-indigo-600 mb-2" />
              <CardTitle>Universal Access</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-base">
                Works with email, social logins, or your existing crypto wallet. No technical knowledge required.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Verification Levels */}
        <div className="mt-20 max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-10 text-gray-900">
            Choose Your Verification Level
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="hover:border-indigo-400 transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Basic</CardTitle>
                  <Badge variant="outline">Most Popular</Badge>
                </div>
                <div className="text-3xl font-bold text-indigo-600">$3</div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li>✓ Government ID verification</li>
                  <li>✓ Basic AML screening</li>
                  <li>✓ 1-year validity</li>
                  <li>✓ Perfect for most services</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-2 border-indigo-600 shadow-xl md:scale-105 bg-indigo-600 text-white">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white">Enhanced</CardTitle>
                  <Badge className="bg-white text-indigo-600">Recommended</Badge>
                </div>
                <div className="text-3xl font-bold">$12</div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li>✓ All Basic features</li>
                  <li>✓ Address verification</li>
                  <li>✓ Biometric verification</li>
                  <li>✓ 2-year validity</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="hover:border-indigo-400 transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Institutional</CardTitle>
                  <Badge variant="outline">Enterprise</Badge>
                </div>
                <div className="text-3xl font-bold text-indigo-600">$45</div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li>✓ All Enhanced features</li>
                  <li>✓ Institution-grade compliance</li>
                  <li>✓ Custom schemas</li>
                  <li>✓ 5-year validity</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-20 text-center text-gray-500 text-sm">
          <p>Powered by Solana Attestation Service</p>
          <p className="mt-2">
            <a href="/privacy" className="hover:text-indigo-600 mr-4">Privacy Policy</a>
            <a href="/terms" className="hover:text-indigo-600">Terms of Service</a>
          </p>
        </footer>
      </div>
    </div>
  );
}
