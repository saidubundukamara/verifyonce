'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, X } from 'lucide-react';

interface RevokeConfirmationModalProps {
  attestationId: string;
  verificationLevel: string;
  onConfirm: (reason: string) => Promise<void>;
  onCancel: () => void;
}

export function RevokeConfirmationModal({
  attestationId,
  verificationLevel,
  onConfirm,
  onCancel,
}: RevokeConfirmationModalProps) {
  const [reason, setReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [revoking, setRevoking] = useState(false);

  const predefinedReasons = [
    'Identity information changed',
    'Document expired or lost',
    'Suspected unauthorized access',
    'User request',
    'Other (specify below)',
  ];

  async function handleRevoke() {
    const finalReason = reason === 'Other (specify below)' ? customReason : reason;

    if (!finalReason.trim()) {
      alert('Please provide a reason for revocation');
      return;
    }

    try {
      setRevoking(true);
      await onConfirm(finalReason);
    } catch (error) {
      console.error('Error revoking attestation:', error);
      alert('Failed to revoke attestation');
    } finally {
      setRevoking(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <h2 className="text-xl font-bold">Revoke Attestation</h2>
          </div>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800">
              <strong>Warning:</strong> This action cannot be undone. Revoking this attestation will:
            </p>
            <ul className="mt-2 text-sm text-red-700 space-y-1 list-disc list-inside">
              <li>Permanently invalidate this attestation on-chain</li>
              <li>Prevent anyone from verifying it in the future</li>
              <li>Require a new verification to get a new attestation</li>
            </ul>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Attestation Details
            </label>
            <div className="p-3 bg-gray-50 rounded-lg text-sm">
              <p>
                <span className="font-medium">Level:</span> {verificationLevel}
              </p>
              <p className="text-gray-500 mt-1">
                ID: {attestationId.substring(0, 16)}...
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Reason for Revocation <span className="text-red-500">*</span>
            </label>
            <div className="space-y-2">
              {predefinedReasons.map(r => (
                <label key={r} className="flex items-center gap-2 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                  <input
                    type="radio"
                    name="reason"
                    value={r}
                    checked={reason === r}
                    onChange={e => setReason(e.target.value)}
                    className="text-blue-600"
                  />
                  <span className="text-sm">{r}</span>
                </label>
              ))}
            </div>
          </div>

          {reason === 'Other (specify below)' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Specify Reason
              </label>
              <textarea
                value={customReason}
                onChange={e => setCustomReason(e.target.value)}
                rows={3}
                placeholder="Please provide details..."
                className="w-full px-3 py-2 border rounded-lg text-sm"
                required
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t">
          <Button variant="outline" onClick={onCancel} className="flex-1" disabled={revoking}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleRevoke}
            className="flex-1"
            disabled={revoking || !reason}
          >
            {revoking ? 'Revoking...' : 'Revoke Attestation'}
          </Button>
        </div>
      </div>
    </div>
  );
}
