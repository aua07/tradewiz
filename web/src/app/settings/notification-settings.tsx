'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/toast';
import { useUser } from '@/hooks/use-user';
import { updateNotificationPreferences } from '@/lib/supabase/profile';

export function NotificationSettings() {
  const { profile, mutate } = useUser();
  const [loading, setLoading] = useState(false);

  const handleToggle = async (type: 'email' | 'push', value: boolean) => {
    setLoading(true);
    try {
      await updateNotificationPreferences(profile?.id!, {
        [type === 'email' ? 'email_notifications' : 'push_notifications']: value,
      });
      await mutate();
      toast({
        title: 'Success',
        description: 'Notification preferences updated',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update notification preferences',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notification Settings</CardTitle>
        <CardDescription>
          Choose how you want to receive notifications from TradeWiz
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="email-notifications">Email Notifications</Label>
              <p className="text-sm text-gray-500">
                Receive email notifications for important updates and alerts
              </p>
            </div>
            <Switch
              id="email-notifications"
              checked={profile?.email_notifications}
              onCheckedChange={(checked) => handleToggle('email', checked)}
              disabled={loading}
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="push-notifications">Push Notifications</Label>
              <p className="text-sm text-gray-500">
                Receive push notifications in your browser
              </p>
            </div>
            <Switch
              id="push-notifications"
              checked={profile?.push_notifications}
              onCheckedChange={(checked) => handleToggle('push', checked)}
              disabled={loading}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}