'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Shield,
  ArrowLeft,
  Trash2,
  Mail,
  Phone,
  Wallet,
  Bell,
  Lock,
  User,
} from 'lucide-react';

/**
 * Account Settings Page
 *
 * Allows users to manage account settings, notifications, and privacy preferences.
 */
export default function SettingsPage() {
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
        <div className="animate-pulse text-gray-600">Loading settings...</div>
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
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push('/dashboard')}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <h1 className="text-2xl font-bold text-gray-900">Account Settings</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-600">
                  {user.email?.address || user.phone?.number || 'Wallet User'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          {/* Profile Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-indigo-600" />
                Profile Information
              </CardTitle>
              <CardDescription>
                Your basic account information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Account Type</Label>
                <div>
                  <Badge variant={isCryptoNative ? "default" : "secondary"}>
                    {isCryptoNative ? 'Crypto Native' : 'Mainstream User'}
                  </Badge>
                </div>
              </div>

              <Separator />

              {user.email && (
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-gray-400" />
                    Email Address
                  </Label>
                  <Input
                    type="email"
                    value={user.email.address}
                    disabled
                    className="bg-gray-50"
                  />
                  <p className="text-xs text-gray-500">
                    Email cannot be changed. Contact support if needed.
                  </p>
                </div>
              )}

              {user.phone && (
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-gray-400" />
                    Phone Number
                  </Label>
                  <Input
                    type="tel"
                    value={user.phone.number}
                    disabled
                    className="bg-gray-50"
                  />
                  <p className="text-xs text-gray-500">
                    Phone number cannot be changed. Contact support if needed.
                  </p>
                </div>
              )}

              {user.wallet && (
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-gray-400" />
                    Wallet Address
                  </Label>
                  <Input
                    type="text"
                    value={user.wallet.address}
                    disabled
                    className="bg-gray-50 font-mono text-sm"
                  />
                  <p className="text-xs text-gray-500">
                    {userData?.user?.walletType} • Connected via Privy
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Verification Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-indigo-600" />
                Verification Status
              </CardTitle>
              <CardDescription>
                Your identity verification level
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Current Status</p>
                  <p className="text-sm text-gray-600 mt-1">
                    {userData?.user?.isVerified
                      ? 'Your identity has been verified'
                      : 'Identity verification pending'}
                  </p>
                </div>
                <Badge variant={userData?.user?.isVerified ? "default" : "secondary"}>
                  {userData?.user?.isVerified ? 'Verified' : 'Unverified'}
                </Badge>
              </div>

              {!userData?.user?.isVerified && (
                <>
                  <Separator />
                  <Button
                    className="w-full"
                    onClick={() => router.push('/verification/start')}
                  >
                    Start Verification Process
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-indigo-600" />
                Notifications
              </CardTitle>
              <CardDescription>
                Manage your notification preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Verification Updates</p>
                  <p className="text-sm text-gray-600">
                    Get notified about verification status changes
                  </p>
                </div>
                <Badge>Coming Soon</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Attestation Expiry</p>
                  <p className="text-sm text-gray-600">
                    Reminders when your attestations are about to expire
                  </p>
                </div>
                <Badge>Coming Soon</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Security Alerts</p>
                  <p className="text-sm text-gray-600">
                    Important security and account updates
                  </p>
                </div>
                <Badge>Coming Soon</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Privacy & Security */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-indigo-600" />
                Privacy & Security
              </CardTitle>
              <CardDescription>
                Manage your privacy settings and data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => router.push('/dashboard/privacy')}
              >
                <Shield className="mr-2 h-4 w-4" />
                Privacy Settings
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => router.push('/dashboard/documents')}
              >
                <Lock className="mr-2 h-4 w-4" />
                My Documents
              </Button>
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="border-red-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <Trash2 className="h-5 w-5" />
                Danger Zone
              </CardTitle>
              <CardDescription>
                Irreversible and destructive actions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Delete Account</h4>
                <p className="text-sm text-gray-600 mb-4">
                  Permanently delete your account and all associated data. This action cannot be undone.
                </p>
                <Button variant="destructive" disabled>
                  Delete My Account
                  <span className="ml-2 text-xs">(Coming Soon)</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
