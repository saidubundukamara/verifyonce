'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@radix-ui/react-checkbox';
import { CheckIcon } from 'lucide-react';

interface BiometricConsentFlowProps {
  onConsent: (granted: boolean) => void;
  onCancel?: () => void;
}

/**
 * Biometric Consent Flow Component
 *
 * GDPR Article 9 Compliant Biometric Data Consent
 * Illinois BIPA Compliant
 *
 * This component collects explicit, informed consent for biometric
 * data processing (facial recognition from selfie verification).
 *
 * Compliance Requirements:
 * - GDPR Article 9: Explicit consent for "special categories" (biometric data)
 * - Illinois BIPA: Written consent with specific disclosures
 * - Clear purpose and retention period
 * - Easy withdrawal mechanism
 */
export function BiometricConsentFlow({ onConsent, onCancel }: BiometricConsentFlowProps) {
  const [understood, setUnderstood] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!understood || !consentGiven) {
      alert('Please read and consent to biometric data processing to continue.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Record consent in database
      const response = await fetch('/api/consents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          consentType: 'BIOMETRIC_PROCESSING',
          consentGiven: true,
          consentText: BIOMETRIC_CONSENT_TEXT,
          consentMethod: 'checkbox',
          consentVersion: '1.0',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to record consent');
      }

      // Notify parent component
      onConsent(true);
    } catch (error) {
      console.error('Error recording consent:', error);
      alert('Failed to record consent. Please try again.');
      setIsSubmitting(false);
    }
  };

  const handleDecline = () => {
    if (onCancel) {
      onCancel();
    } else {
      onConsent(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-900 p-6">
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Biometric Data Consent Required
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              We need your explicit consent to process your biometric data for identity verification.
            </p>
          </div>

          {/* Important Notice */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <p className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
              📋 What you&apos;re consenting to:
            </p>
            <p className="text-sm text-blue-800 dark:text-blue-200">
              We will collect facial recognition data from your selfie photograph to verify your identity by matching it against your government-issued ID photo.
            </p>
          </div>

          {/* Detailed Information */}
          <div className="space-y-4">
            {/* What we collect */}
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                What biometric data we collect:
              </h3>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700 dark:text-gray-300">
                <li>Selfie photograph</li>
                <li>Facial recognition data extracted from your selfie</li>
                <li>Face matching score (compared to your government ID photo)</li>
                <li>Liveness detection results (to prevent fraud)</li>
              </ul>
            </div>

            {/* How we use it */}
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                How we use your biometric data:
              </h3>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700 dark:text-gray-300">
                <li>To verify your identity (match selfie to government ID)</li>
                <li>To detect liveness (ensure you&apos;re not using a photo of a photo)</li>
                <li>To prevent fraud and identity theft</li>
                <li>To comply with KYC (Know Your Customer) regulations</li>
              </ul>
            </div>

            {/* Your rights */}
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                Your rights:
              </h3>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700 dark:text-gray-300">
                <li>You can withdraw consent at any time in your Privacy Settings</li>
                <li>Your biometric data will be automatically deleted after 90 days maximum</li>
                <li>We will NEVER sell or share your biometric data with third parties</li>
                <li>You have the right to request immediate deletion at any time</li>
                <li>You can request a copy of your biometric data (GDPR Article 15)</li>
              </ul>
            </div>

            {/* Retention */}
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
              <h3 className="font-semibold text-yellow-900 dark:text-yellow-100 mb-2">
                ⏱️ Data Retention:
              </h3>
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                Your biometric data will be <strong>automatically deleted after 90 days</strong> or immediately upon your request, whichever comes first.
                Your verification attestation will remain valid, but the underlying biometric data will be permanently destroyed.
              </p>
            </div>

            {/* Illinois BIPA Notice */}
            <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
              <h3 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
                🏛️ Illinois BIPA Compliance:
              </h3>
              <p className="text-sm text-purple-800 dark:text-purple-200">
                If you are an Illinois resident, this consent complies with the Illinois Biometric Information Privacy Act (BIPA).
                We will never sell, lease, or otherwise profit from your biometric data.
              </p>
            </div>
          </div>

          {/* Consent Checkboxes */}
          <div className="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-4">
            <div className="flex items-start space-x-3">
              <button
                type="button"
                onClick={() => setUnderstood(!understood)}
                className="mt-1 flex-shrink-0"
                aria-label="I have read and understood"
              >
                <div className={`
                  w-5 h-5 border-2 rounded flex items-center justify-center
                  ${understood
                    ? 'bg-blue-600 border-blue-600'
                    : 'border-gray-300 dark:border-gray-600'}
                `}>
                  {understood && <CheckIcon className="w-3 h-3 text-white" />}
                </div>
              </button>
              <label
                htmlFor="understood"
                className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer"
                onClick={() => setUnderstood(!understood)}
              >
                I have read and understand how my biometric data will be collected, used, stored, and retained.
              </label>
            </div>

            <div className="flex items-start space-x-3">
              <button
                type="button"
                onClick={() => setConsentGiven(!consentGiven)}
                className="mt-1 flex-shrink-0"
                aria-label="I explicitly consent"
              >
                <div className={`
                  w-5 h-5 border-2 rounded flex items-center justify-center
                  ${consentGiven
                    ? 'bg-green-600 border-green-600'
                    : 'border-gray-300 dark:border-gray-600'}
                `}>
                  {consentGiven && <CheckIcon className="w-3 h-3 text-white" />}
                </div>
              </button>
              <label
                htmlFor="consent"
                className="text-sm font-semibold text-gray-900 dark:text-white cursor-pointer"
                onClick={() => setConsentGiven(!consentGiven)}
              >
                I explicitly consent to the collection and processing of my biometric data as described above.
              </label>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button
              type="button"
              variant="outline"
              onClick={handleDecline}
              disabled={isSubmitting}
              className="flex-1"
            >
              Decline
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={!understood || !consentGiven || isSubmitting}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white disabled:opacity-50"
            >
              {isSubmitting ? 'Recording consent...' : 'I Consent - Continue'}
            </Button>
          </div>

          {/* Legal Footer */}
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            By clicking &quot;I Consent&quot;, you provide explicit written consent for biometric processing under GDPR Article 9 and Illinois BIPA.
            You can withdraw this consent at any time in your <strong>Privacy Settings</strong>.
          </p>
        </div>
      </Card>
    </div>
  );
}

/**
 * Formal consent text that will be stored in the database
 * This exact text is shown to the user and recorded with the consent
 */
const BIOMETRIC_CONSENT_TEXT = `
I explicitly consent to VerifyOnce collecting and processing my biometric data
(facial recognition from selfie photograph) for the purpose of identity verification.

I understand that:
- My biometric data will be used to verify my identity by comparing my selfie to my government-issued ID photo
- My biometric data will be automatically deleted after 90 days maximum
- I can withdraw this consent at any time in my Privacy Settings
- I can request immediate deletion of my biometric data at any time
- My biometric data will never be sold or shared with third parties
- This processing is compliant with GDPR Article 9 and Illinois BIPA

I have read and understood the full biometric consent disclosure provided during the verification process.
`.trim();
