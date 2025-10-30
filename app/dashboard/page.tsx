'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Shield,
  FileText,
  Award,
  Settings,
  LogOut,
  Wallet,
  CheckCircle,
  Clock,
  XCircle,
  ArrowRight,
  Share2,
} from 'lucide-react';

/**
 * User Dashboard
 *
 * Main dashboard showing verification status, attestations, and account management.
 * Adapts UI based on user segment (crypto-native vs. mainstream).
 */
export default function DashboardPage() {
  const { user, authenticated, ready, logout } = usePrivy();
  const router = useRouter();
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (ready && !authenticated) {
      router.push('/');
      return;
    }

    if (authenticated && user) {
      fetchUserData();
    }
  }, [ready, authenticated, user, router]);

  const fetchUserData = async () => {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        setUserData(data.data);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!ready || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  if (!authenticated || !user) {
    return null;
  }

  const isCryptoNative = userData?.segment === 'crypto_native';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">VerifyOnce</h1>
              <Badge variant={isCryptoNative ? "default" : "secondary"}>
                {isCryptoNative ? 'Crypto Native' : 'Account'}
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-600">
                  {user.email?.address || user.phone?.number || 'Wallet User'}
                </p>
                {user.wallet && (
                  <p className="text-xs font-mono text-gray-400">
                    {user.wallet.address.slice(0, 6)}...{user.wallet.address.slice(-4)}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => logout()}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Status & Actions */}
          <div className="lg:col-span-2 space-y-6">
            {/* Verification Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-indigo-600" />
                  {isCryptoNative ? 'Verification Status' : 'Identity Verification'}
                </CardTitle>
                <CardDescription>
                  {isCryptoNative
                    ? 'Your KYC attestation status'
                    : 'Your identity verification status'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!userData?.user?.isVerified ? (
                  <div className="text-center py-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-100 rounded-full mb-4">
                      <Clock className="h-8 w-8 text-yellow-600" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">Not Verified Yet</h3>
                    <p className="text-gray-600 mb-6">
                      {isCryptoNative
                        ? 'Start your KYC verification to get your on-chain attestation'
                        : 'Complete identity verification to unlock all features'}
                    </p>
                    <Button size="lg" onClick={() => router.push('/verification/start')}>
                      Start Verification
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                      <CheckCircle className="h-8 w-8 text-green-600" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">Verified</h3>
                    <p className="text-gray-600 mb-6">
                      Your identity has been successfully verified
                    </p>
                    {/* Action buttons to access attestations */}
                    <div className="flex gap-3 justify-center">
                      <Button onClick={() => router.push('/attestations')}>
                        View My Attestations
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Clickable Attestations Card */}
              <button
                onClick={() => router.push('/attestations')}
                className="w-full text-left hover:scale-105 transition-transform"
              >
                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-600">
                      {isCryptoNative ? 'Attestations' : 'Verifications'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <Award className="h-5 w-5 text-indigo-600" />
                      <span className="text-2xl font-bold">{userData?.stats?.attestations || 0}</span>
                      <ArrowRight className="h-4 w-4 ml-auto text-gray-400" />
                    </div>
                  </CardContent>
                </Card>
              </button>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    Documents
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-indigo-600" />
                    <span className="text-2xl font-bold">{userData?.stats?.documents || 0}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    Verifications
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-indigo-600" />
                    <span className="text-2xl font-bold">{userData?.stats?.verifications || 0}</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Your latest verification activities</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <p>No activity yet</p>
                  <p className="text-sm mt-2">Start a verification to see your activity here</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Account & Settings */}
          <div className="space-y-6">
            {/* Account Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Account</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <Badge variant={userData?.user?.isVerified ? "default" : "secondary"} className="mt-1">
                    {userData?.user?.isVerified ? 'Verified' : 'Unverified'}
                  </Badge>
                </div>

                <Separator />

                <div>
                  <p className="text-sm text-gray-600">Authentication</p>
                  <p className="font-medium mt-1">{userData?.user?.authMethod}</p>
                </div>

                {isCryptoNative && user.wallet && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Wallet</p>
                      <div className="flex items-center gap-2">
                        <Wallet className="h-4 w-4 text-gray-400" />
                        <span className="font-mono text-sm">
                          {user.wallet.address.slice(0, 8)}...{user.wallet.address.slice(-8)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {userData?.user?.walletType}
                      </p>
                    </div>
                  </>
                )}

                <Separator />

                <div>
                  <p className="text-sm text-gray-600">Member Since</p>
                  <p className="text-sm mt-1">
                    {userData?.user?.createdAt
                      ? new Date(userData.user.createdAt).toLocaleDateString()
                      : 'N/A'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => router.push('/attestations')}
                >
                  <Award className="mr-2 h-4 w-4" />
                  My Attestations
                </Button>
                <Button variant="outline" className="w-full justify-start" asChild>
                  <a href="/dashboard/settings">
                    <Settings className="mr-2 h-4 w-4" />
                    Account Settings
                  </a>
                </Button>
                <Button variant="outline" className="w-full justify-start" asChild>
                  <a href="/dashboard/privacy">
                    <Shield className="mr-2 h-4 w-4" />
                    Privacy Settings
                  </a>
                </Button>
                <Button variant="outline" className="w-full justify-start" asChild>
                  <a href="/dashboard/documents">
                    <FileText className="mr-2 h-4 w-4" />
                    My Documents
                  </a>
                </Button>
              </CardContent>
            </Card>

            {/* Help & Support */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Need Help?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">
                  Check out our documentation or contact support
                </p>
                <div className="space-y-2">
                  <Button variant="link" className="w-full justify-start p-0 h-auto text-sm">
                    View Documentation
                  </Button>
                  <Button variant="link" className="w-full justify-start p-0 h-auto text-sm">
                    Contact Support
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
