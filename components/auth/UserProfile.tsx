'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useEffect, useState } from 'react';
import { segmentUser, getSegmentLabels, type UserSegmentData } from '@/lib/utils/user-segmentation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { LogOut, ArrowRight, User, Wallet } from 'lucide-react';

export default function UserProfile() {
  const { user, authenticated, ready, logout } = usePrivy();
  const [segmentData, setSegmentData] = useState<UserSegmentData | null>(null);

  useEffect(() => {
    if (user) {
      const data = segmentUser(user);
      setSegmentData(data);
    }
  }, [user]);

  if (!ready || !authenticated || !user) {
    return null;
  }

  const labels = segmentData ? getSegmentLabels(segmentData.segment) : null;
  const userInitial = user.email?.address?.[0]?.toUpperCase() || user.phone?.number?.[0] || 'U';

  return (
    <Card className="w-full max-w-md shadow-lg">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback>{userInitial}</AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg">
                {segmentData?.segment === 'crypto_native' ? 'Web3 User' : 'Welcome'}
              </CardTitle>
              <CardDescription className="text-sm">
                {user.email?.address || user.phone?.number || 'Wallet User'}
              </CardDescription>
            </div>
          </div>
          <Button
            onClick={logout}
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              {labels?.wallet || 'Account'}
            </span>
            <span className="font-mono text-sm">
              {user.wallet?.address
                ? `${user.wallet.address.slice(0, 4)}...${user.wallet.address.slice(-4)}`
                : 'N/A'}
            </span>
          </div>

          <Separator />

          {segmentData && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground flex items-center gap-2">
                <User className="h-4 w-4" />
                User Type
              </span>
              <Badge variant={segmentData.segment === 'crypto_native' ? 'default' : 'secondary'}>
                {segmentData.segment === 'crypto_native' ? 'Crypto Native' : 'Mainstream'}
              </Badge>
            </div>
          )}

          {segmentData?.features.showWalletDetails && user.wallet?.walletClientType && (
            <>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Wallet Type</span>
                <Badge variant="outline" className="capitalize">
                  {user.wallet.walletClientType}
                </Badge>
              </div>
            </>
          )}
        </div>

        <Separator className="my-4" />

        <Button asChild className="w-full" size="lg">
          <a href="/dashboard">
            Go to Dashboard
            <ArrowRight className="ml-2 h-4 w-4" />
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
