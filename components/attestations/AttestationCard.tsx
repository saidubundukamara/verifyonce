'use client';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Shield, ExternalLink, Share2, XCircle, Calendar, MapPin } from 'lucide-react';
import { format } from 'date-fns';

interface AttestationCardProps {
  attestation: {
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
  };
  onViewDetails?: () => void;
  onShare?: () => void;
  onRevoke?: () => void;
}

export function AttestationCard({ attestation, onViewDetails, onShare, onRevoke }: AttestationCardProps) {
  const statusConfig = {
    active: { color: 'bg-green-500', label: 'Active', badgeVariant: 'default' as const },
    expiring: { color: 'bg-yellow-500', label: 'Expiring Soon', badgeVariant: 'secondary' as const },
    expired: { color: 'bg-gray-500', label: 'Expired', badgeVariant: 'secondary' as const },
    revoked: { color: 'bg-red-500', label: 'Revoked', badgeVariant: 'destructive' as const },
  };

  const levelConfig = {
    BASIC: { color: 'text-blue-600', label: 'Basic', icon: '🔵' },
    ENHANCED: { color: 'text-purple-600', label: 'Enhanced', icon: '🟣' },
    INSTITUTIONAL: { color: 'text-amber-600', label: 'Institutional', icon: '🟡' },
  };

  const config = statusConfig[attestation.status];
  const levelInfo = levelConfig[attestation.verificationLevel];

  const issuedDate = attestation.issuedAt instanceof Date
    ? attestation.issuedAt
    : new Date(attestation.issuedAt);

  const expiresDate = attestation.expiresAt instanceof Date
    ? attestation.expiresAt
    : new Date(attestation.expiresAt);

  const explorerUrl = `https://explorer.solana.com/tx/${attestation.transactionSignature}${
    process.env.NEXT_PUBLIC_SOLANA_NETWORK === 'devnet' ? '?cluster=devnet' : ''
  }`;

  return (
    <Card className="p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className={`font-semibold text-lg ${levelInfo.color}`}>
              {levelInfo.icon} {levelInfo.label} KYC
            </h3>
            <p className="text-sm text-gray-500">
              Attestation #{attestation.attestationId.substring(0, 8)}...
            </p>
          </div>
        </div>
        <Badge variant={config.badgeVariant}>
          <div className={`w-2 h-2 rounded-full ${config.color} mr-2`} />
          {config.label}
        </Badge>
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <MapPin className="w-4 h-4" />
          <span>Jurisdiction: {attestation.jurisdiction}</span>
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Calendar className="w-4 h-4" />
          <span>Issued: {format(issuedDate, 'MMM dd, yyyy')}</span>
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Calendar className="w-4 h-4" />
          <span
            className={
              attestation.status === 'expiring'
                ? 'text-yellow-600 font-medium'
                : attestation.status === 'expired'
                ? 'text-red-600 font-medium'
                : ''
            }
          >
            Expires: {format(expiresDate, 'MMM dd, yyyy')}
          </span>
        </div>
      </div>

      {attestation.revokedAt && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-800">
            <XCircle className="w-4 h-4 inline mr-1" />
            Revoked on {format(new Date(attestation.revokedAt), 'MMM dd, yyyy')}
          </p>
        </div>
      )}

      <div className="flex gap-2 pt-4 border-t">
        <Button variant="outline" size="sm" onClick={onViewDetails} className="flex-1">
          View Details
        </Button>

        {attestation.status === 'active' && (
          <>
            <Button variant="outline" size="sm" onClick={onShare}>
              <Share2 className="w-4 h-4 mr-1" />
              Share
            </Button>
            <Button variant="outline" size="sm" onClick={onRevoke}>
              <XCircle className="w-4 h-4 mr-1" />
              Revoke
            </Button>
          </>
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={() => window.open(explorerUrl, '_blank')}
        >
          <ExternalLink className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
}
