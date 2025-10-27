'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Shield,
  ArrowLeft,
  Download,
  Eye,
  EyeOff,
  Trash2,
  Lock,
  FileText,
  AlertCircle,
  CheckCircle,
  Clock,
  Database,
  Share2,
} from 'lucide-react';

/**
 * Privacy Settings Page
 *
 * GDPR-compliant privacy controls including:
 * - Consent management
 * - Data access requests
 * - Data deletion requests
 * - Privacy preferences
 * - Audit log access
 */
export default function PrivacyPage() {
  const { user, authenticated, ready } = usePrivy();
  const router = useRouter();
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [consents, setConsents] = useState({
    dataProcessing: true,
    marketing: false,
    analytics: true,
    thirdPartySharing: false,
  });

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

  const handleConsentChange = (key: string, value: boolean) => {
    setConsents(prev => ({ ...prev, [key]: value }));
    // TODO: API call to update consent
  };

  const handleDataExport = async () => {
    // TODO: Implement data export
    console.log('Exporting user data...');
  };

  const handleDataDeletion = async () => {
    // TODO: Implement data deletion request
    console.log('Requesting data deletion...');
  };

  if (!ready || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-600">Loading privacy settings...</div>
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
              <h1 className="text-2xl font-bold text-gray-900">Privacy Settings</h1>
            </div>
            <Badge variant="secondary" className="flex items-center gap-2">
              <Shield className="h-3 w-3" />
              GDPR Compliant
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          {/* Privacy Overview */}
          <Card className="border-indigo-200 bg-indigo-50">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-indigo-600 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-indigo-900 mb-1">
                    Your Privacy Matters
                  </h3>
                  <p className="text-sm text-indigo-700">
                    We are committed to protecting your privacy and complying with GDPR, CCPA, and other data protection regulations.
                    You have full control over your data and how it&apos;s used.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Consent Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-indigo-600" />
                Consent Management
              </CardTitle>
              <CardDescription>
                Control how your data is used and processed
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1 flex-1 pr-4">
                    <Label htmlFor="data-processing" className="font-medium">
                      Data Processing
                    </Label>
                    <p className="text-sm text-gray-600">
                      Required for identity verification and attestation services
                    </p>
                  </div>
                  <Switch
                    id="data-processing"
                    checked={consents.dataProcessing}
                    disabled
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1 flex-1 pr-4">
                    <Label htmlFor="analytics" className="font-medium">
                      Analytics
                    </Label>
                    <p className="text-sm text-gray-600">
                      Help us improve the platform with anonymous usage data
                    </p>
                  </div>
                  <Switch
                    id="analytics"
                    checked={consents.analytics}
                    onCheckedChange={(checked) => handleConsentChange('analytics', checked)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1 flex-1 pr-4">
                    <Label htmlFor="marketing" className="font-medium">
                      Marketing Communications
                    </Label>
                    <p className="text-sm text-gray-600">
                      Receive updates, newsletters, and promotional content
                    </p>
                  </div>
                  <Switch
                    id="marketing"
                    checked={consents.marketing}
                    onCheckedChange={(checked) => handleConsentChange('marketing', checked)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1 flex-1 pr-4">
                    <Label htmlFor="third-party" className="font-medium">
                      Third-Party Sharing
                    </Label>
                    <p className="text-sm text-gray-600">
                      Share attestations with verified third-party applications
                    </p>
                  </div>
                  <Switch
                    id="third-party"
                    checked={consents.thirdPartySharing}
                    onCheckedChange={(checked) => handleConsentChange('thirdPartySharing', checked)}
                  />
                </div>
              </div>

              <div className="pt-4">
                <p className="text-xs text-gray-500">
                  Last updated: {new Date().toLocaleDateString()}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Data Access & Portability */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-indigo-600" />
                Data Access & Portability
              </CardTitle>
              <CardDescription>
                Access, download, or delete your personal data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-start justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Download className="h-4 w-4 text-gray-600" />
                      <h4 className="font-medium">Export Your Data</h4>
                    </div>
                    <p className="text-sm text-gray-600">
                      Download all your personal information, verification data, and documents in a machine-readable format (JSON).
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleDataExport} className="ml-4">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>

                <div className="flex items-start justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Eye className="h-4 w-4 text-gray-600" />
                      <h4 className="font-medium">View Audit Log</h4>
                    </div>
                    <p className="text-sm text-gray-600">
                      See a complete history of all actions performed on your account, including logins, verifications, and data access.
                    </p>
                  </div>
                  <Button variant="outline" size="sm" className="ml-4">
                    <Eye className="h-4 w-4 mr-2" />
                    View
                  </Button>
                </div>

                <div className="flex items-start justify-between p-4 border rounded-lg border-red-200 bg-red-50">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Trash2 className="h-4 w-4 text-red-600" />
                      <h4 className="font-medium text-red-900">Request Data Deletion</h4>
                    </div>
                    <p className="text-sm text-red-700">
                      Permanently delete all your personal data. This action cannot be undone and will revoke all attestations.
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDataDeletion}
                    className="ml-4"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Attestation Sharing */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-indigo-600" />
                Attestation Sharing
              </CardTitle>
              <CardDescription>
                Manage who can access your verification attestations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                  <Share2 className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No Active Shares</h3>
                <p className="text-gray-600 mb-4">
                  {userData?.user?.isVerified
                    ? 'You haven\'t shared your attestations with any applications yet'
                    : 'Complete verification to share your attestations with third-party applications'}
                </p>
                {!userData?.user?.isVerified && (
                  <Button onClick={() => router.push('/verification/start')}>
                    Start Verification
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Data Retention */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-indigo-600" />
                Data Retention
              </CardTitle>
              <CardDescription>
                How long we keep your data
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-sm text-gray-600">
                <div className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full mt-2" />
                  <div>
                    <p className="font-medium text-gray-900">Verification Data</p>
                    <p>Retained for the duration of your account plus 7 years for compliance purposes</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full mt-2" />
                  <div>
                    <p className="font-medium text-gray-900">Documents</p>
                    <p>Encrypted and stored until you request deletion or close your account</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full mt-2" />
                  <div>
                    <p className="font-medium text-gray-900">Blockchain Attestations</p>
                    <p>Permanently stored on Solana blockchain but can be revoked at any time</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full mt-2" />
                  <div>
                    <p className="font-medium text-gray-900">Audit Logs</p>
                    <p>Retained for 3 years for security and compliance purposes</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Compliance & Legal */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-600" />
                Compliance & Legal
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="link" className="w-full justify-start p-0 h-auto text-sm">
                View Privacy Policy
              </Button>
              <Button variant="link" className="w-full justify-start p-0 h-auto text-sm">
                View Terms of Service
              </Button>
              <Button variant="link" className="w-full justify-start p-0 h-auto text-sm">
                View Cookie Policy
              </Button>
              <Button variant="link" className="w-full justify-start p-0 h-auto text-sm">
                Contact Data Protection Officer
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
