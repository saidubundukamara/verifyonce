'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Shield, Mail, BarChart3, Share2, AlertCircle } from 'lucide-react';

export interface ConsentSummary {
  total: number;
  active: number;
  withdrawn: number;
  expired: number;
  byType: Record<string, boolean>;
}

/**
 * ConsentManagement Component
 *
 * GDPR-compliant consent management UI.
 * Allows users to view and manage their consent preferences.
 */
export function ConsentManagement({ userId }: { userId?: string }) {
  const [consents, setConsents] = useState<Record<string, boolean>>({
    BIOMETRIC_PROCESSING: false,
    DATA_PROCESSING: false,
    MARKETING_EMAIL: false,
    MARKETING_SMS: false,
    ANALYTICS_COOKIES: false,
    THIRD_PARTY_SHARING: false,
  });
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    if (userId) {
      fetchConsents();
    }
  }, [userId]);

  const fetchConsents = async () => {
    try {
      const response = await fetch('/api/consents');
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data.byType) {
          setConsents(data.data.byType);
        }
      }
    } catch (error) {
      console.error('Error fetching consents:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateConsent = async (consentType: string, value: boolean) => {
    setUpdating(consentType);
    try {
      const response = await fetch('/api/consents', {
        method: value ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consentType,
        }),
      });

      if (response.ok) {
        setConsents((prev) => ({ ...prev, [consentType]: value }));
      } else {
        // Revert on error
        console.error('Failed to update consent');
      }
    } catch (error) {
      console.error('Error updating consent:', error);
    } finally {
      setUpdating(null);
    }
  };

  const consentItems = [
    {
      type: 'BIOMETRIC_PROCESSING',
      icon: Shield,
      label: 'Biometric Data Processing',
      description: 'Required for identity verification with facial recognition',
      required: true,
      badge: 'GDPR Article 9',
    },
    {
      type: 'DATA_PROCESSING',
      icon: Shield,
      label: 'Personal Data Processing',
      description: 'Required to process your identity verification',
      required: true,
      badge: 'GDPR Article 6',
    },
    {
      type: 'MARKETING_EMAIL',
      icon: Mail,
      label: 'Marketing Emails',
      description: 'Product updates, new features, and special offers',
      required: false,
    },
    {
      type: 'MARKETING_SMS',
      icon: Mail,
      label: 'Marketing SMS',
      description: 'SMS notifications about product updates',
      required: false,
    },
    {
      type: 'ANALYTICS_COOKIES',
      icon: BarChart3,
      label: 'Analytics Cookies',
      description: 'Help us improve the platform with usage analytics',
      required: false,
    },
    {
      type: 'THIRD_PARTY_SHARING',
      icon: Share2,
      label: 'Third-Party Data Sharing',
      description: 'Share verification data with partner services',
      required: false,
    },
  ];

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Privacy Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-16 bg-gray-200 rounded" />
            <div className="h-16 bg-gray-200 rounded" />
            <div className="h-16 bg-gray-200 rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-indigo-600" />
          Privacy Preferences
        </CardTitle>
        <CardDescription>
          Manage your consent and data processing preferences
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {consentItems.map((item, index) => (
            <div key={item.type}>
              {index > 0 && <Separator className="my-4" />}
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-3 flex-1">
                  <div className="mt-1">
                    <item.icon className="h-5 w-5 text-gray-400" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium">{item.label}</p>
                      {item.required && (
                        <Badge variant="secondary" className="text-xs">
                          Required
                        </Badge>
                      )}
                      {item.badge && (
                        <Badge variant="outline" className="text-xs">
                          {item.badge}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">{item.description}</p>
                    {item.required && (
                      <div className="flex items-start gap-2 mt-2 p-2 bg-yellow-50 rounded-md">
                        <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <p className="text-xs text-yellow-800">
                          This consent is required for the service to function. Withdrawing it will limit platform features.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex-shrink-0">
                  <Switch
                    checked={consents[item.type] || false}
                    onCheckedChange={(checked) => updateConsent(item.type, checked)}
                    disabled={updating === item.type}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <Separator className="my-6" />

        <div className="text-xs text-gray-500 space-y-2">
          <p>
            <strong>Your Rights:</strong> You can withdraw consent at any time. Withdrawing consent does not affect the lawfulness of processing based on consent before withdrawal.
          </p>
          <p>
            For more information, see our{' '}
            <a href="/privacy" className="underline hover:text-indigo-600">
              Privacy Policy
            </a>{' '}
            and{' '}
            <a href="/terms" className="underline hover:text-indigo-600">
              Terms of Service
            </a>
            .
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
