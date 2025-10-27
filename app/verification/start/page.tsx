'use client';

import { useState, useEffect } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DocumentUpload } from '@/components/verification/DocumentUpload';
import { BiometricConsentFlow } from '@/components/verification/BiometricConsentFlow';
import { ArrowRight, ArrowLeft, CheckCircle, Shield } from 'lucide-react';
import { VerificationLevel } from '@prisma/client';

type Step = 'select-tier' | 'upload-documents' | 'review' | 'submitting';

export default function StartVerificationPage() {
  const { user, authenticated } = usePrivy();
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<Step>('select-tier');
  const [selectedTier, setSelectedTier] = useState<VerificationLevel>('BASIC');
  const [documentIds, setDocumentIds] = useState<{
    governmentId?: string;
    selfie?: string;
    proofOfAddress?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showBiometricConsent, setShowBiometricConsent] = useState(false);
  const [biometricConsentGiven, setBiometricConsentGiven] = useState(false);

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
        'Basic AML screening',
        'Valid for 1 year',
        'Quick approval',
      ],
      requiredDocs: ['Government ID'],
      badge: 'Most Popular',
    },
    {
      level: 'ENHANCED' as VerificationLevel,
      name: 'Enhanced Verification',
      price: 15,
      description: 'Required for most DeFi platforms',
      features: [
        'Government ID + Biometric',
        'Address verification',
        'Advanced AML screening',
        'Valid for 2 years',
      ],
      requiredDocs: ['Government ID', 'Selfie', 'Proof of Address'],
      badge: 'Recommended',
    },
    {
      level: 'INSTITUTIONAL' as VerificationLevel,
      name: 'Institutional Verification',
      price: 50,
      description: 'Institution-grade compliance',
      features: [
        'All Enhanced features',
        'Institution-grade AML',
        'Custom attestation schemas',
        'Valid for 5 years',
      ],
      requiredDocs: ['Government ID', 'Selfie', 'Proof of Address'],
      badge: 'Premium',
    },
  ];

  const selectedTierDetails = tiers.find(t => t.level === selectedTier)!;

  const handleTierSelect = (tier: VerificationLevel) => {
    setSelectedTier(tier);

    // Show biometric consent for Enhanced and Institutional tiers
    if (tier === 'ENHANCED' || tier === 'INSTITUTIONAL') {
      setShowBiometricConsent(true);
    } else {
      setCurrentStep('upload-documents');
    }
  };

  const handleBiometricConsent = (granted: boolean) => {
    setShowBiometricConsent(false);

    if (granted) {
      setBiometricConsentGiven(true);
      setCurrentStep('upload-documents');
    } else {
      // User declined biometric consent - stay on tier selection
      setError('Biometric consent is required for Enhanced and Institutional tiers. Please select Basic tier or provide consent.');
      setCurrentStep('select-tier');
    }
  };

  const handleDocumentUpload = (docType: string, documentId: string) => {
    setDocumentIds(prev => ({ ...prev, [docType]: documentId }));
  };

  const canProceedToReview = () => {
    if (selectedTier === 'BASIC') {
      return !!documentIds.governmentId;
    }
    return !!(
      documentIds.governmentId &&
      documentIds.selfie &&
      documentIds.proofOfAddress
    );
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);

    try {
      const docIds = [
        documentIds.governmentId,
        documentIds.selfie,
        documentIds.proofOfAddress,
      ].filter(Boolean) as string[];

      const response = await fetch('/api/verifications/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level: selectedTier,
          documentIds: docIds,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to start verification');
      }

      const result = await response.json();
      const verificationId = result.data.verification.id;

      // Redirect to status page
      router.push(`/verification/${verificationId}/status`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start verification');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-12">
      {/* Biometric Consent Modal */}
      {showBiometricConsent && (
        <BiometricConsentFlow
          onConsent={handleBiometricConsent}
          onCancel={() => {
            setShowBiometricConsent(false);
            setError('Biometric consent is required for Enhanced and Institutional tiers.');
          }}
        />
      )}

      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Start Verification</h1>
          <p className="text-lg text-gray-600">
            Complete your identity verification in just a few minutes
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex justify-center items-center gap-4 mb-8">
          <div className={`flex items-center gap-2 ${currentStep === 'select-tier' ? 'text-indigo-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'select-tier' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}>
              1
            </div>
            <span className="font-medium">Select Tier</span>
          </div>
          <div className="w-12 h-0.5 bg-gray-300" />
          <div className={`flex items-center gap-2 ${currentStep === 'upload-documents' || currentStep === 'review' ? 'text-indigo-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'upload-documents' || currentStep === 'review' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}>
              2
            </div>
            <span className="font-medium">Upload Documents</span>
          </div>
          <div className="w-12 h-0.5 bg-gray-300" />
          <div className={`flex items-center gap-2 ${currentStep === 'review' ? 'text-indigo-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'review' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}>
              3
            </div>
            <span className="font-medium">Review & Submit</span>
          </div>
        </div>

        {/* Step 1: Select Tier */}
        {currentStep === 'select-tier' && (
          <div className="space-y-6">
            {error && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-900">
                {error}
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Choose Your Verification Level</CardTitle>
                <CardDescription>
                  Select the verification tier that matches your needs
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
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
                        <Badge>{tier.badge}</Badge>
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
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button size="lg" onClick={() => handleTierSelect(selectedTier)}>
                Continue
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Upload Documents */}
        {currentStep === 'upload-documents' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Upload Required Documents</CardTitle>
                    <CardDescription>
                      {selectedTierDetails.name} - ${selectedTierDetails.price}
                    </CardDescription>
                  </div>
                  <Button variant="outline" onClick={() => setCurrentStep('select-tier')}>
                    Change Tier
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Government ID (required for all tiers) */}
                <DocumentUpload
                  documentType="GOVERNMENT_ID"
                  onUploadComplete={(id) => handleDocumentUpload('governmentId', id)}
                  onUploadError={(error) => setError(error)}
                  required
                />

                {/* Selfie (Enhanced + Institutional) */}
                {(selectedTier === 'ENHANCED' || selectedTier === 'INSTITUTIONAL') && (
                  <DocumentUpload
                    documentType="SELFIE"
                    onUploadComplete={(id) => handleDocumentUpload('selfie', id)}
                    onUploadError={(error) => setError(error)}
                    required
                  />
                )}

                {/* Proof of Address (Enhanced + Institutional) */}
                {(selectedTier === 'ENHANCED' || selectedTier === 'INSTITUTIONAL') && (
                  <DocumentUpload
                    documentType="PROOF_OF_ADDRESS"
                    onUploadComplete={(id) => handleDocumentUpload('proofOfAddress', id)}
                    onUploadError={(error) => setError(error)}
                    required
                  />
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep('select-tier')}>
                <ArrowLeft className="mr-2 h-5 w-5" />
                Back
              </Button>
              <Button
                size="lg"
                onClick={() => setCurrentStep('review')}
                disabled={!canProceedToReview()}
              >
                Review & Submit
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Review & Submit */}
        {currentStep === 'review' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Review Your Submission</CardTitle>
                <CardDescription>
                  Please review your information before submitting
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Verification Details */}
                <div>
                  <h3 className="font-semibold mb-3">Verification Details</h3>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Verification Level:</span>
                      <span className="font-semibold">{selectedTierDetails.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Price:</span>
                      <span className="font-semibold">${selectedTierDetails.price} USD</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Estimated Time:</span>
                      <span className="font-semibold">15-30 minutes</span>
                    </div>
                  </div>
                </div>

                {/* Uploaded Documents */}
                <div>
                  <h3 className="font-semibold mb-3">Uploaded Documents</h3>
                  <div className="space-y-2">
                    {documentIds.governmentId && (
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="h-5 w-5" />
                        <span>Government ID uploaded</span>
                      </div>
                    )}
                    {documentIds.selfie && (
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="h-5 w-5" />
                        <span>Selfie photo uploaded</span>
                      </div>
                    )}
                    {documentIds.proofOfAddress && (
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="h-5 w-5" />
                        <span>Proof of address uploaded</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Privacy Notice */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex gap-3">
                    <Shield className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-blue-900">
                      <p className="font-semibold mb-1">Your Privacy is Protected</p>
                      <p>
                        All documents are encrypted with AES-256 encryption. Only you control who can access your verification.
                        You can delete your data anytime from your dashboard.
                      </p>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-900">
                    {error}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep('upload-documents')}>
                <ArrowLeft className="mr-2 h-5 w-5" />
                Back
              </Button>
              <Button
                size="lg"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Submit for Verification'}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
