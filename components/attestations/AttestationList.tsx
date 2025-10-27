'use client';

import { useState } from 'react';
import { AttestationCard } from './AttestationCard';
import { Badge } from '@/components/ui/badge';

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

interface AttestationListProps {
  attestations: Attestation[];
  stats: {
    total: number;
    active: number;
    expiring: number;
    expired: number;
    revoked: number;
  };
  onViewDetails: (id: string) => void;
  onShare: (id: string) => void;
  onRevoke: (id: string) => void;
}

type FilterType = 'all' | 'active' | 'expiring' | 'expired' | 'revoked';
type LevelFilter = 'all' | 'BASIC' | 'ENHANCED' | 'INSTITUTIONAL';

export function AttestationList({
  attestations,
  stats,
  onViewDetails,
  onShare,
  onRevoke,
}: AttestationListProps) {
  const [filter, setFilter] = useState<FilterType>('all');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');

  const filters: { value: FilterType; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: stats.total },
    { value: 'active', label: 'Active', count: stats.active },
    { value: 'expiring', label: 'Expiring Soon', count: stats.expiring },
    { value: 'expired', label: 'Expired', count: stats.expired },
    { value: 'revoked', label: 'Revoked', count: stats.revoked },
  ];

  const levelFilters: { value: LevelFilter; label: string }[] = [
    { value: 'all', label: 'All Levels' },
    { value: 'BASIC', label: 'Basic' },
    { value: 'ENHANCED', label: 'Enhanced' },
    { value: 'INSTITUTIONAL', label: 'Institutional' },
  ];

  // Apply filters
  let filtered = attestations.filter(a => {
    if (filter !== 'all' && a.status !== filter) return false;
    if (levelFilter !== 'all' && a.verificationLevel !== levelFilter) return false;
    return true;
  });

  return (
    <div>
      {/* Filter Bar */}
      <div className="mb-6 space-y-4">
        <div className="flex gap-2 flex-wrap">
          {filters.map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {f.label}
              <Badge variant="secondary" className="ml-2">
                {f.count}
              </Badge>
            </button>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          {levelFilters.map(l => (
            <button
              key={l.value}
              onClick={() => setLevelFilter(l.value)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                levelFilter === l.value
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Attestation Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-2">
            <svg
              className="w-16 h-16 mx-auto"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <p className="text-gray-600 font-medium">No attestations found</p>
          <p className="text-gray-500 text-sm">
            {filter !== 'all' || levelFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Complete a verification to get your first attestation'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(attestation => (
            <AttestationCard
              key={attestation.id}
              attestation={attestation}
              onViewDetails={() => onViewDetails(attestation.id)}
              onShare={() => onShare(attestation.id)}
              onRevoke={() => onRevoke(attestation.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
