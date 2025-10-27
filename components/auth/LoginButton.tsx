'use client';

import { useLogin, usePrivy } from '@privy-io/react-auth';
import { useEffect } from 'react';
import { segmentUser, trackUserSegment } from '@/lib/utils/user-segmentation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Shield, Wallet } from 'lucide-react';

export default function LoginButton() {
  const { login } = useLogin({
    onComplete: async ({ user, isNewUser }) => {
      console.log('Login complete:', { user, isNewUser });

      try {
        // Segment the user for personalized experience
        const segmentData = segmentUser(user);
        console.log('User segment:', segmentData);

        // Track user segment for analytics
        trackUserSegment(user.id, segmentData.segment, segmentData.indicators);

        // Sync user with backend (will create if new, update if existing)
        const response = await fetch('/api/auth/me');
        if (!response.ok) {
          console.error('Failed to sync user with backend');
          // Continue anyway - user is authenticated with Privy
        }

        // Redirect to appropriate flow
        if (isNewUser) {
          if (segmentData.segment === 'crypto_native') {
            window.location.href = '/onboarding/crypto';
          } else {
            window.location.href = '/onboarding/simple';
          }
        } else {
          window.location.href = '/dashboard';
        }
      } catch (error) {
        console.error('Error in login callback:', error);
        // Still redirect even if sync fails
        window.location.href = '/dashboard';
      }
    },
    onError: (error) => {
      console.error('Login error:', error);
    },
  });

  const { ready, authenticated } = usePrivy();

  // Don't render until Privy is ready
  if (!ready) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="flex items-center justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </CardContent>
      </Card>
    );
  }

  // If already authenticated, show logout instead
  if (authenticated) {
    return null;
  }

  return (
    <Card className="w-full max-w-md shadow-lg">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Get Started</CardTitle>
        <CardDescription>
          Choose how you want to verify your identity
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button
          onClick={login}
          size="lg"
          className="w-full"
        >
          <Shield className="mr-2 h-5 w-5" />
          Verify My Identity
        </Button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              or
            </span>
          </div>
        </div>

        <Button
          onClick={login}
          variant="outline"
          size="lg"
          className="w-full"
        >
          <Wallet className="mr-2 h-5 w-5" />
          Connect Wallet
        </Button>

        <p className="text-sm text-muted-foreground text-center pt-4">
          Use email, phone, social login, or connect your existing Solana wallet
        </p>
      </CardContent>
    </Card>
  );
}
