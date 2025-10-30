'use client';

import { useState, useEffect } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Loader2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

type VerificationStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'FAILED'
  | 'EXPIRED';

interface VerificationData {
  verification: {
    id: string;
    level: string;
    status: VerificationStatus;
    progress: number;
    currentStep: string;
    estimatedCompletion?: string;
    startedAt: string;
    completedAt?: string;
  };
  cost: {
    charged: number;
    currency: string;
  };
}

export default function VerificationStatusPage() {
  const { authenticated } = usePrivy();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const verificationId = params.id as string;

  const [data, setData] = useState<VerificationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [processingSession, setProcessingSession] = useState(false);

  const fetchStatus = async () => {
    try {
      const response = await fetch(`/api/verifications/${verificationId}/status`);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch status');
      }

      const result = await response.json();
      setData(result.data);
      setError(null);

      // Stop auto-refresh if verification is complete
      if (['APPROVED', 'COMPLETED', 'REJECTED', 'FAILED', 'EXPIRED'].includes(result.data.verification.status)) {
        setAutoRefresh(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load status');
    } finally {
      setLoading(false);
    }
  };

  const completeSession = async (sessionId: string) => {
    setProcessingSession(true);
    try {
      console.log('Processing Stripe session:', sessionId);
      const response = await fetch(`/api/verifications/${verificationId}/complete-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to complete session');
      }

      const result = await response.json();
      console.log('Session completed:', result);

      // Clean the URL by removing session_id parameter
      const url = new URL(window.location.href);
      url.searchParams.delete('session_id');
      window.history.replaceState({}, '', url.toString());

      // Fetch updated status
      await fetchStatus();
    } catch (err) {
      console.error('Failed to complete session:', err);
      setError(err instanceof Error ? err.message : 'Failed to process verification results');
    } finally {
      setProcessingSession(false);
    }
  };

  useEffect(() => {
    if (!authenticated) {
      router.push('/');
      return;
    }

    // Check for session_id in URL (returned from Stripe)
    const sessionId = searchParams.get('session_id');

    if (sessionId) {
      // Process Stripe session results immediately
      console.log('Found session_id in URL, processing Stripe results...');
      completeSession(sessionId);
    } else {
      // No session_id, just fetch regular status
      fetchStatus();
    }
  }, [authenticated, verificationId]);

  // Auto-refresh every 10 seconds for in-progress verifications
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchStatus();
    }, 10000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const getStatusIcon = (status: VerificationStatus) => {
    switch (status) {
      case 'PENDING':
      case 'IN_PROGRESS':
      case 'SUBMITTED':
      case 'UNDER_REVIEW':
        return <Loader2 className="h-12 w-12 text-blue-600 animate-spin" />;
      case 'APPROVED':
      case 'COMPLETED':
        return <CheckCircle className="h-12 w-12 text-green-600" />;
      case 'REJECTED':
      case 'FAILED':
        return <XCircle className="h-12 w-12 text-red-600" />;
      case 'EXPIRED':
        return <AlertCircle className="h-12 w-12 text-orange-600" />;
      default:
        return <Clock className="h-12 w-12 text-gray-600" />;
    }
  };

  const getStatusColor = (status: VerificationStatus) => {
    switch (status) {
      case 'PENDING':
      case 'IN_PROGRESS':
      case 'SUBMITTED':
      case 'UNDER_REVIEW':
        return 'bg-blue-100 text-blue-800';
      case 'APPROVED':
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'REJECTED':
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      case 'EXPIRED':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusMessage = (status: VerificationStatus) => {
    switch (status) {
      case 'PENDING':
        return 'Your verification is queued for processing.';
      case 'IN_PROGRESS':
        return 'We are currently verifying your documents.';
      case 'SUBMITTED':
        return 'Your documents have been submitted for review.';
      case 'UNDER_REVIEW':
        return 'Your verification is under manual review.';
      case 'APPROVED':
        return 'Your verification has been approved! Your attestation is being generated.';
      case 'COMPLETED':
        return 'Verification complete! Your digital identity attestation is ready.';
      case 'REJECTED':
        return 'Your verification was rejected. Please check the details below.';
      case 'FAILED':
        return 'Verification failed. Please try again or contact support.';
      case 'EXPIRED':
        return 'This verification has expired. Please start a new verification.';
      default:
        return 'Checking verification status...';
    }
  };

  if (loading || processingSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-12">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-indigo-600 mb-4" />
            <p className="text-gray-600">
              {processingSession
                ? 'Processing your verification results from Stripe...'
                : 'Loading verification status...'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-12">
        <div className="container mx-auto px-4 max-w-2xl">
          <Card className="border-red-200">
            <CardContent className="pt-6">
              <div className="text-center">
                <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Error Loading Status</h2>
                <p className="text-gray-600 mb-4">{error}</p>
                <Button onClick={() => router.push('/dashboard')}>
                  Return to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { verification, cost } = data;
  const isComplete = ['APPROVED', 'COMPLETED'].includes(verification.status);
  const isFailed = ['REJECTED', 'FAILED', 'EXPIRED'].includes(verification.status);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-12">
      <div className="container mx-auto px-4 max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Verification Status</h1>
          <p className="text-lg text-gray-600">
            Tracking verification {verificationId.slice(0, 8)}...
          </p>
        </div>

        {/* Status Card */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Current Status</CardTitle>
                <CardDescription>{verification.currentStep}</CardDescription>
              </div>
              <Badge className={getStatusColor(verification.status)}>
                {verification.status.replace('_', ' ')}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Status Icon & Message */}
            <div className="text-center py-6">
              <div className="flex justify-center mb-4">
                {getStatusIcon(verification.status)}
              </div>
              <p className="text-lg text-gray-700">{getStatusMessage(verification.status)}</p>
            </div>

            {/* Progress Bar */}
            {!isComplete && !isFailed && (
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>Progress</span>
                  <span>{verification.progress}%</span>
                </div>
                <Progress value={verification.progress} className="h-2" />
              </div>
            )}

            {/* Verification Details */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Verification Level:</span>
                <span className="font-semibold">{verification.level}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Cost:</span>
                <span className="font-semibold">${cost.charged} {cost.currency}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Started:</span>
                <span className="font-semibold">
                  {new Date(verification.startedAt).toLocaleString()}
                </span>
              </div>
              {verification.completedAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Completed:</span>
                  <span className="font-semibold">
                    {new Date(verification.completedAt).toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            {/* Auto-refresh indicator */}
            {autoRefresh && (
              <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Auto-refreshing every 10 seconds</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Success Actions */}
        {isComplete && (
          <Card className="border-green-200 bg-green-50/50">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <CheckCircle className="h-16 w-16 text-green-600 mx-auto" />
                <div>
                  <h3 className="text-xl font-semibold mb-2">Verification Complete!</h3>
                  <p className="text-gray-700 mb-4">
                    Your digital identity attestation is ready. You can now use it across all supported platforms.
                  </p>
                </div>
                <div className="flex gap-3 justify-center">
                  <Button onClick={() => router.push('/dashboard')}>
                    View Dashboard
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  <Button variant="outline" onClick={() => router.push('/attestations')}>
                    View Attestation
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Failed Actions */}
        {isFailed && (
          <Card className="border-red-200 bg-red-50/50">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <XCircle className="h-16 w-16 text-red-600 mx-auto" />
                <div>
                  <h3 className="text-xl font-semibold mb-2">Verification {verification.status}</h3>
                  <p className="text-gray-700 mb-4">
                    {verification.status === 'REJECTED'
                      ? 'Your documents did not pass verification. Please review the requirements and try again.'
                      : 'An error occurred during verification. Please try again or contact support.'}
                  </p>
                </div>
                <div className="flex gap-3 justify-center">
                  <Button onClick={() => router.push('/verification/start')}>
                    Start New Verification
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  <Button variant="outline" onClick={() => router.push('/dashboard')}>
                    Return to Dashboard
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Refresh Button */}
        {!autoRefresh && !isComplete && !isFailed && (
          <div className="text-center">
            <Button variant="outline" onClick={fetchStatus}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh Status
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
