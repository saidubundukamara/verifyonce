'use client';

import { useEffect, useState } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { AttestationList } from '@/components/attestations/AttestationList';
import { ShareAttestationModal } from '@/components/attestations/ShareAttestationModal';
import { RevokeConfirmationModal } from '@/components/attestations/RevokeConfirmationModal';
import { Shield, TrendingUp, AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';

interface Attestation {
  id: string;
  attestationId: string;
  verificationLevel: 'BASIC' | 'ENHANCED' | 'INSTITUTIONAL';
  jurisdiction: string;
  issuedAt: Date;
  expiresAt: Date;
  revokedAt?: Date | null;
  isActive: boolean;
  status: 'active' | 'expiring' | 'expired' | 'revoked';
  transactionSignature: string;
}

interface Stats {
  total: number;
  active: number;
  expiring: number;
  expired: number;
  revoked: number;
}

export default function AttestationsPage() {
  const { ready, authenticated, user } = usePrivy();
  const router = useRouter();

  const [attestations, setAttestations] = useState<Attestation[]>([]);
  const [stats, setStats] = useState<Stats>({
    total: 0,
    active: 0,
    expiring: 0,
    expired: 0,
    revoked: 0,
  });
  const [loading, setLoading] = useState(true);

  // Modal states
  const [selectedAttestation, setSelectedAttestation] = useState<Attestation | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showRevokeModal, setShowRevokeModal] = useState(false);

  useEffect(() => {
    if (ready && !authenticated) {
      router.push('/');
    } else if (authenticated) {
      fetchAttestations();
    }
  }, [ready, authenticated]);

  async function fetchAttestations() {
    try {
      setLoading(true);
      const response = await fetch('/api/attestations');

      if (!response.ok) {
        throw new Error('Failed to fetch attestations');
      }

      const data = await response.json();

      // Convert date strings to Date objects
      const processedAttestations = data.attestations.map((a: any) => ({
        ...a,
        issuedAt: new Date(a.issuedAt),
        expiresAt: new Date(a.expiresAt),
        revokedAt: a.revokedAt ? new Date(a.revokedAt) : null,
      }));

      setAttestations(processedAttestations);
      setStats(data.stats);
    } catch (error) {
      console.error('Error fetching attestations:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleViewDetails(id: string) {
    router.push(`/attestations/${id}`);
  }

  function handleShare(id: string) {
    const attestation = attestations.find(a => a.id === id);
    if (attestation) {
      setSelectedAttestation(attestation);
      setShowShareModal(true);
    }
  }

  function handleRevoke(id: string) {
    const attestation = attestations.find(a => a.id === id);
    if (attestation) {
      setSelectedAttestation(attestation);
      setShowRevokeModal(true);
    }
  }

  async function confirmRevoke(reason: string) {
    if (!selectedAttestation) return;

    try {
      const response = await fetch(`/api/attestations/${selectedAttestation.id}/revoke`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });

      if (!response.ok) {
        throw new Error('Failed to revoke attestation');
      }

      // Refresh attestations list
      await fetchAttestations();

      // Close modal
      setShowRevokeModal(false);
      setSelectedAttestation(null);

      alert('Attestation revoked successfully');
    } catch (error) {
      console.error('Error revoking attestation:', error);
      throw error; // Propagate to modal for error handling
    }
  }

  if (!ready || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading attestations...</p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="container mx-auto px-4 py-12">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-4 bg-white/20 rounded-xl backdrop-blur-sm">
              <Shield className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-4xl font-bold">My Attestations</h1>
              <p className="text-blue-100 mt-1">
                Manage your blockchain-verified identity credentials
              </p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-8">
            <StatCard
              icon={<Shield className="w-5 h-5" />}
              label="Total"
              value={stats.total}
              color="bg-white/20"
            />
            <StatCard
              icon={<CheckCircle2 className="w-5 h-5" />}
              label="Active"
              value={stats.active}
              color="bg-green-500/20"
            />
            <StatCard
              icon={<Clock className="w-5 h-5" />}
              label="Expiring"
              value={stats.expiring}
              color="bg-yellow-500/20"
            />
            <StatCard
              icon={<AlertCircle className="w-5 h-5" />}
              label="Expired"
              value={stats.expired}
              color="bg-gray-500/20"
            />
            <StatCard
              icon={<XCircle className="w-5 h-5" />}
              label="Revoked"
              value={stats.revoked}
              color="bg-red-500/20"
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {stats.total === 0 ? (
          <EmptyState />
        ) : (
          <AttestationList
            attestations={attestations}
            stats={stats}
            onViewDetails={handleViewDetails}
            onShare={handleShare}
            onRevoke={handleRevoke}
          />
        )}
      </div>

      {/* Modals */}
      {showShareModal && selectedAttestation && (
        <ShareAttestationModal
          attestationId={selectedAttestation.id}
          onClose={() => {
            setShowShareModal(false);
            setSelectedAttestation(null);
          }}
        />
      )}

      {showRevokeModal && selectedAttestation && (
        <RevokeConfirmationModal
          attestationId={selectedAttestation.attestationId}
          verificationLevel={selectedAttestation.verificationLevel}
          onConfirm={confirmRevoke}
          onCancel={() => {
            setShowRevokeModal(false);
            setSelectedAttestation(null);
          }}
        />
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className={`${color} backdrop-blur-sm p-4 rounded-lg`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-sm font-medium">{label}</span>
      </div>
      <div className="text-3xl font-bold">{value}</div>
    </div>
  );
}

function EmptyState() {
  const router = useRouter();

  return (
    <div className="text-center py-16">
      <div className="inline-block p-6 bg-blue-50 rounded-full mb-6">
        <Shield className="w-16 h-16 text-blue-600" />
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">No Attestations Yet</h2>
      <p className="text-gray-600 mb-8 max-w-md mx-auto">
        Complete a verification to receive your first blockchain-verified identity attestation
      </p>
      <button
        onClick={() => router.push('/verification/start')}
        className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
      >
        Start Verification
      </button>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
        <FeatureCard
          icon={<Shield className="w-6 h-6 text-blue-600" />}
          title="Blockchain Verified"
          description="Attestations are stored on Solana for permanent verification"
        />
        <FeatureCard
          icon={<TrendingUp className="w-6 h-6 text-green-600" />}
          title="Reusable"
          description="Verify once, use everywhere across Web3 applications"
        />
        <FeatureCard
          icon={<CheckCircle2 className="w-6 h-6 text-purple-600" />}
          title="Privacy-First"
          description="Control what data you share with selective disclosure"
        />
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="p-6 bg-white rounded-lg border">
      <div className="mb-3">{icon}</div>
      <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );
}
