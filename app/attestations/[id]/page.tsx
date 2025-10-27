'use client';

import { useEffect, useState } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { QRCodeViewer } from '@/components/attestations/QRCodeViewer';
import { ShareAttestationModal } from '@/components/attestations/ShareAttestationModal';
import { RevokeConfirmationModal } from '@/components/attestations/RevokeConfirmationModal';
import {
  ArrowLeft,
  Shield,
  Calendar,
  MapPin,
  TrendingUp,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Share2,
  Download,
} from 'lucide-react';
import { format } from 'date-fns';

interface AttestationDetails {
  id: string;
  attestationId: string;
  attestationHash: string;
  transactionSignature: string;
  schemaId: string;
  attestationData: any;
  verificationLevel: 'BASIC' | 'ENHANCED' | 'INSTITUTIONAL';
  jurisdiction: string;
  amlCompliant: boolean;
  riskScore: number;
  biometricVerified: boolean;
  issuedAt: Date;
  expiresAt: Date;
  revokedAt?: Date | null;
  revocationReason?: string | null;
  isActive: boolean;
  createdAt: Date;
  verification?: {
    id: string;
    status: string;
    provider: string;
    completedAt: Date;
  } | null;
  explorerUrl: string;
  status: 'active' | 'expiring' | 'expired' | 'revoked';
}

export default function AttestationDetailsPage() {
  const { ready, authenticated } = usePrivy();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [attestation, setAttestation] = useState<AttestationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);

  useEffect(() => {
    if (ready && !authenticated) {
      router.push('/');
    } else if (authenticated) {
      fetchAttestationDetails();
    }
  }, [ready, authenticated, id]);

  async function fetchAttestationDetails() {
    try {
      setLoading(true);
      const response = await fetch(`/api/attestations/${id}`);

      if (!response.ok) {
        throw new Error('Failed to fetch attestation details');
      }

      const data = await response.json();

      // Convert date strings to Date objects
      const processed = {
        ...data.attestation,
        issuedAt: new Date(data.attestation.issuedAt),
        expiresAt: new Date(data.attestation.expiresAt),
        revokedAt: data.attestation.revokedAt ? new Date(data.attestation.revokedAt) : null,
        createdAt: new Date(data.attestation.createdAt),
        verification: data.attestation.verification
          ? {
              ...data.attestation.verification,
              completedAt: new Date(data.attestation.verification.completedAt),
            }
          : null,
      };

      setAttestation(processed);
    } catch (error) {
      console.error('Error fetching attestation details:', error);
      router.push('/attestations');
    } finally {
      setLoading(false);
    }
  }

  async function handleRevoke(reason: string) {
    if (!attestation) return;

    try {
      const response = await fetch(`/api/attestations/${attestation.id}/revoke`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });

      if (!response.ok) {
        throw new Error('Failed to revoke attestation');
      }

      // Refresh attestation details
      await fetchAttestationDetails();

      setShowRevokeModal(false);
      alert('Attestation revoked successfully');
    } catch (error) {
      console.error('Error revoking attestation:', error);
      throw error;
    }
  }

  if (!ready || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading attestation details...</p>
        </div>
      </div>
    );
  }

  if (!authenticated || !attestation) {
    return null;
  }

  const levelConfig = {
    BASIC: { color: 'text-blue-600', bg: 'bg-blue-50', label: 'Basic', icon: '🔵' },
    ENHANCED: { color: 'text-purple-600', bg: 'bg-purple-50', label: 'Enhanced', icon: '🟣' },
    INSTITUTIONAL: { color: 'text-amber-600', bg: 'bg-amber-50', label: 'Institutional', icon: '🟡' },
  };

  const levelInfo = levelConfig[attestation.verificationLevel];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="container mx-auto px-4 py-8">
          <button
            onClick={() => router.push('/attestations')}
            className="flex items-center gap-2 text-white/80 hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Attestations
          </button>

          <div className="flex items-center gap-4">
            <div className={`p-4 ${levelInfo.bg} rounded-xl`}>
              <Shield className={`w-8 h-8 ${levelInfo.color}`} />
            </div>
            <div>
              <h1 className="text-3xl font-bold">
                {levelInfo.icon} {levelInfo.label} Attestation
              </h1>
              <p className="text-blue-100 mt-1">
                ID: {attestation.attestationId.substring(0, 16)}...
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Status Card */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold mb-4">Status</h2>
              <div className="flex items-center gap-4">
                {attestation.status === 'active' && (
                  <Badge className="bg-green-500">
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    Active
                  </Badge>
                )}
                {attestation.status === 'expiring' && (
                  <Badge className="bg-yellow-500">
                    <Calendar className="w-4 h-4 mr-1" />
                    Expiring Soon
                  </Badge>
                )}
                {attestation.status === 'expired' && (
                  <Badge variant="secondary">Expired</Badge>
                )}
                {attestation.status === 'revoked' && (
                  <Badge variant="destructive">
                    <XCircle className="w-4 h-4 mr-1" />
                    Revoked
                  </Badge>
                )}
              </div>

              {attestation.revokedAt && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-800">
                    <strong>Revoked:</strong> {format(attestation.revokedAt, 'MMM dd, yyyy')}
                  </p>
                  {attestation.revocationReason && (
                    <p className="text-sm text-red-700 mt-1">
                      Reason: {attestation.revocationReason}
                    </p>
                  )}
                </div>
              )}
            </Card>

            {/* Details Card */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold mb-4">Attestation Details</h2>
              <div className="space-y-4">
                <DetailRow
                  icon={<Calendar className="w-5 h-5 text-gray-500" />}
                  label="Issued"
                  value={format(attestation.issuedAt, 'MMMM dd, yyyy')}
                />
                <DetailRow
                  icon={<Calendar className="w-5 h-5 text-gray-500" />}
                  label="Expires"
                  value={format(attestation.expiresAt, 'MMMM dd, yyyy')}
                />
                <DetailRow
                  icon={<MapPin className="w-5 h-5 text-gray-500" />}
                  label="Jurisdiction"
                  value={attestation.jurisdiction}
                />
                <DetailRow
                  icon={<TrendingUp className="w-5 h-5 text-gray-500" />}
                  label="Risk Score"
                  value={`${attestation.riskScore}/100`}
                />
                <DetailRow
                  icon={<CheckCircle2 className="w-5 h-5 text-gray-500" />}
                  label="AML Compliant"
                  value={attestation.amlCompliant ? 'Yes' : 'No'}
                />
                <DetailRow
                  icon={<CheckCircle2 className="w-5 h-5 text-gray-500" />}
                  label="Biometric Verified"
                  value={attestation.biometricVerified ? 'Yes' : 'No'}
                />
              </div>
            </Card>

            {/* Blockchain Info Card */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold mb-4">Blockchain Information</h2>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-gray-500">Attestation Hash</label>
                  <p className="font-mono text-sm break-all">{attestation.attestationHash}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Transaction Signature</label>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-sm break-all flex-1">
                      {attestation.transactionSignature}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(attestation.explorerUrl, '_blank')}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Schema ID</label>
                  <p className="font-mono text-sm break-all">{attestation.schemaId}</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Column - Actions */}
          <div className="space-y-6">
            {/* Actions Card */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold mb-4">Actions</h2>
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setShowQRCode(!showQRCode)}
                >
                  <Download className="w-4 h-4 mr-2" />
                  {showQRCode ? 'Hide QR Code' : 'Show QR Code'}
                </Button>

                {attestation.status === 'active' && (
                  <>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => setShowShareModal(true)}
                    >
                      <Share2 className="w-4 h-4 mr-2" />
                      Share Attestation
                    </Button>
                    <Button
                      variant="destructive"
                      className="w-full justify-start"
                      onClick={() => setShowRevokeModal(true)}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Revoke Attestation
                    </Button>
                  </>
                )}

                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.open(attestation.explorerUrl, '_blank')}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View on Explorer
                </Button>
              </div>
            </Card>

            {/* QR Code */}
            {showQRCode && (
              <Card className="p-6">
                <h2 className="text-lg font-semibold mb-4">QR Code</h2>
                <QRCodeViewer attestationId={attestation.id} size={250} />
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showShareModal && (
        <ShareAttestationModal
          attestationId={attestation.id}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {showRevokeModal && (
        <RevokeConfirmationModal
          attestationId={attestation.attestationId}
          verificationLevel={attestation.verificationLevel}
          onConfirm={handleRevoke}
          onCancel={() => setShowRevokeModal(false)}
        />
      )}
    </div>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      {icon}
      <div className="flex-1">
        <p className="text-sm text-gray-500">{label}</p>
        <p className="font-medium">{value}</p>
      </div>
    </div>
  );
}
