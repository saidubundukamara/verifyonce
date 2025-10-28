'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  FileText,
  ArrowLeft,
  Download,
  Eye,
  Trash2,
  Upload,
  Lock,
  Calendar,
  FileCheck,
  AlertCircle,
} from 'lucide-react';

/**
 * Documents Page
 *
 * Displays user's uploaded documents and verification materials.
 * Shows document status, encryption info, and download options.
 */
export default function DocumentsPage() {
  const { user, authenticated, ready } = usePrivy();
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
        <div className="animate-pulse text-gray-600">Loading documents...</div>
      </div>
    );
  }

  if (!authenticated || !user) {
    return null;
  }

  const isCryptoNative = userData?.segment === 'crypto_native';

  // Placeholder data - will be replaced with actual API calls
  const documents: any[] = [];
  const hasDocuments = documents.length > 0;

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
              <h1 className="text-2xl font-bold text-gray-900">My Documents</h1>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant="secondary" className="flex items-center gap-2">
                <Lock className="h-3 w-3" />
                AES-256 Encrypted
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="space-y-6">
          {/* Info Banner */}
          <Card className="border-indigo-200 bg-indigo-50">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Lock className="h-5 w-5 text-indigo-600 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-indigo-900 mb-1">
                    Your documents are encrypted and secure
                  </h3>
                  <p className="text-sm text-indigo-700">
                    All documents are encrypted with AES-256 encryption at rest and TLS 1.3 in transit.
                    {isCryptoNative && ' Documents are permanently stored on Arweave blockchain for immutability.'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Documents Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Total Documents
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-indigo-600" />
                  <span className="text-2xl font-bold">
                    {userData?.stats?.documents || 0}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Verified Documents
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <FileCheck className="h-5 w-5 text-green-600" />
                  <span className="text-2xl font-bold">0</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Storage Used
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Upload className="h-5 w-5 text-indigo-600" />
                  <span className="text-2xl font-bold">0 MB</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Documents List */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Documents</CardTitle>
                  <CardDescription>
                    View and manage your uploaded verification documents
                  </CardDescription>
                </div>
                {hasDocuments && (
                  <Button>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Document
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {!hasDocuments ? (
                <div className="text-center py-12">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                    <FileText className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No documents yet</h3>
                  <p className="text-gray-600 mb-6">
                    {userData?.user?.isVerified
                      ? 'Your verification documents will appear here once uploaded'
                      : 'Start the verification process to upload your identity documents'}
                  </p>
                  {!userData?.user?.isVerified ? (
                    <Button onClick={() => router.push('/verification/start')}>
                      Start Verification
                    </Button>
                  ) : (
                    <Button variant="outline">
                      <Upload className="mr-2 h-4 w-4" />
                      Upload Document
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Placeholder for document list - will be populated with actual data */}
                  {documents.map((doc: any) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center w-10 h-10 bg-indigo-100 rounded">
                          <FileText className="h-5 w-5 text-indigo-600" />
                        </div>
                        <div>
                          <p className="font-medium">{doc.name}</p>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(doc.uploadedAt).toLocaleDateString()}
                            </span>
                            <Badge variant={doc.verified ? 'default' : 'secondary'} className="text-xs">
                              {doc.verified ? 'Verified' : 'Pending'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Document Types Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-indigo-600" />
                Accepted Document Types
              </CardTitle>
              <CardDescription>
                The following document types are accepted for verification
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-2">Identity Documents</h4>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full" />
                      Passport
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full" />
                      Driver&apos;s License
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full" />
                      National ID Card
                    </li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Address Verification</h4>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full" />
                      Utility Bill (recent)
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full" />
                      Bank Statement
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full" />
                      Government Letter
                    </li>
                  </ul>
                </div>
              </div>
              <Separator className="my-4" />
              <div className="text-sm text-gray-600">
                <p className="font-medium mb-2">Requirements:</p>
                <ul className="space-y-1 ml-4">
                  <li>• Documents must be clear and readable</li>
                  <li>• All four corners must be visible</li>
                  <li>• No glare or shadows on the document</li>
                  <li>• File formats: JPG, PNG, PDF (max 10MB)</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
