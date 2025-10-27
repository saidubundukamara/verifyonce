'use client';

import { useState, useEffect } from 'react';
import { Download, ExternalLink, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface QRCodeViewerProps {
  attestationId: string;
  size?: number;
}

export function QRCodeViewer({ attestationId, size = 300 }: QRCodeViewerProps) {
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [verifyUrl, setVerifyUrl] = useState('');

  useEffect(() => {
    fetchQRCode();
  }, [attestationId]);

  async function fetchQRCode() {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/attestations/${attestationId}/qr-code?size=${size}`
      );

      if (!response.ok) {
        throw new Error('Failed to generate QR code');
      }

      const data = await response.json();
      setQrCodeData(data.qrCode);
      setVerifyUrl(data.qrData.verifyUrl);
    } catch (error) {
      console.error('Error fetching QR code:', error);
    } finally {
      setLoading(false);
    }
  }

  async function downloadQRCode() {
    if (!qrCodeData) return;

    // Convert data URL to blob
    const response = await fetch(qrCodeData);
    const blob = await response.blob();

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `verifyonce-attestation-${attestationId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function copyVerifyUrl() {
    navigator.clipboard.writeText(verifyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* QR Code Display */}
      <div className="flex justify-center p-6 bg-white rounded-lg border">
        {qrCodeData && (
          <img
            src={qrCodeData}
            alt="Attestation QR Code"
            className="rounded-lg shadow-md"
            style={{ width: size, height: size }}
          />
        )}
      </div>

      {/* Verify URL */}
      <div className="p-4 bg-gray-50 rounded-lg">
        <label className="text-sm font-medium text-gray-700 mb-2 block">
          Verification URL
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={verifyUrl}
            readOnly
            className="flex-1 px-3 py-2 bg-white border rounded-lg text-sm font-mono"
          />
          <Button variant="outline" size="sm" onClick={copyVerifyUrl}>
            {copied ? (
              <Check className="w-4 h-4 text-green-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button variant="outline" onClick={downloadQRCode} className="flex-1">
          <Download className="w-4 h-4 mr-2" />
          Download QR Code
        </Button>
        <Button
          variant="outline"
          onClick={() => window.open(verifyUrl, '_blank')}
          className="flex-1"
        >
          <ExternalLink className="w-4 h-4 mr-2" />
          Open Verify Page
        </Button>
      </div>

      {/* Instructions */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="font-medium text-blue-900 mb-2">How to use</h4>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Share this QR code with anyone who needs to verify your identity</li>
          <li>They can scan it with their phone camera</li>
          <li>Or visit the verification URL to check the attestation</li>
          <li>The attestation data is stored on the Solana blockchain</li>
        </ul>
      </div>
    </div>
  );
}
