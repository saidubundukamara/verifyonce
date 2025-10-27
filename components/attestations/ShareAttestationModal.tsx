'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { QRCodeViewer } from './QRCodeViewer';
import { X, Mail, Link2, QrCode } from 'lucide-react';

interface ShareAttestationModalProps {
  attestationId: string;
  onClose: () => void;
}

type ShareMethod = 'qr' | 'link' | 'email';

export function ShareAttestationModal({ attestationId, onClose }: ShareAttestationModalProps) {
  const [method, setMethod] = useState<ShareMethod>('qr');
  const [creating, setCreating] = useState(false);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [shareData, setShareData] = useState({
    appName: '',
    expiresIn: 30, // days
    dataFields: [] as string[],
  });

  async function createShareLink() {
    try {
      setCreating(true);
      const response = await fetch(`/api/attestations/${attestationId}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appName: shareData.appName || 'Unknown App',
          expiresIn: shareData.expiresIn,
          dataFields: shareData.dataFields.length > 0 ? shareData.dataFields : null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create share link');
      }

      const data = await response.json();
      setShareLink(data.share.deepLink);
    } catch (error) {
      console.error('Error creating share link:', error);
      alert('Failed to create share link');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-bold">Share Attestation</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Share Method Selector */}
          <div className="flex gap-2">
            <button
              onClick={() => setMethod('qr')}
              className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                method === 'qr'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <QrCode className="w-6 h-6 mx-auto mb-2" />
              <p className="font-medium">QR Code</p>
              <p className="text-xs text-gray-500">Scan to verify</p>
            </button>

            <button
              onClick={() => setMethod('link')}
              className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                method === 'link'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Link2 className="w-6 h-6 mx-auto mb-2" />
              <p className="font-medium">Share Link</p>
              <p className="text-xs text-gray-500">Copy and share</p>
            </button>

            <button
              onClick={() => setMethod('email')}
              className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                method === 'email'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Mail className="w-6 h-6 mx-auto mb-2" />
              <p className="font-medium">Email</p>
              <p className="text-xs text-gray-500">Send via email</p>
            </button>
          </div>

          {/* QR Code Method */}
          {method === 'qr' && (
            <QRCodeViewer attestationId={attestationId} size={300} />
          )}

          {/* Share Link Method */}
          {method === 'link' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  App/Recipient Name (Optional)
                </label>
                <input
                  type="text"
                  value={shareData.appName}
                  onChange={e => setShareData({ ...shareData, appName: e.target.value })}
                  placeholder="e.g., Coinbase, OpenSea"
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Link Expiry
                </label>
                <select
                  value={shareData.expiresIn}
                  onChange={e => setShareData({ ...shareData, expiresIn: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value={1}>1 day</option>
                  <option value={7}>7 days</option>
                  <option value={30}>30 days</option>
                  <option value={90}>90 days</option>
                  <option value={365}>1 year</option>
                </select>
              </div>

              {!shareLink ? (
                <Button onClick={createShareLink} disabled={creating} className="w-full">
                  {creating ? 'Creating...' : 'Generate Share Link'}
                </Button>
              ) : (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm font-medium text-green-900 mb-2">
                    Share link created!
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={shareLink}
                      readOnly
                      className="flex-1 px-3 py-2 bg-white border rounded-lg text-sm font-mono"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigator.clipboard.writeText(shareLink)}
                    >
                      Copy
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Email Method */}
          {method === 'email' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recipient Email
                </label>
                <input
                  type="email"
                  placeholder="recipient@example.com"
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message (Optional)
                </label>
                <textarea
                  rows={4}
                  placeholder="Add a personal message..."
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <Button className="w-full">Send Email</Button>

              <p className="text-xs text-gray-500 text-center">
                Email functionality coming soon
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
