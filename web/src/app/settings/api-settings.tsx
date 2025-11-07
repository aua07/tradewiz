'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/toast';
import { useSupabase } from '@/lib/supabase/provider';
import { generateAPIKey, revokeAPIKey } from '@/lib/supabase/api-keys';

export function APISettings() {
  const { supabase } = useSupabase();
  const [loading, setLoading] = useState(false);
  const [apiKeys, setApiKeys] = useState([]);

  const handleGenerateKey = async () => {
    setLoading(true);
    try {
      const key = await generateAPIKey(supabase);
      setApiKeys([...apiKeys, key]);
      toast({
        title: 'Success',
        description: 'API key generated successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to generate API key',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    try {
      await revokeAPIKey(supabase, keyId);
      setApiKeys(apiKeys.filter((key) => key.id !== keyId));
      toast({
        title: 'Success',
        description: 'API key revoked successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to revoke API key',
        variant: 'destructive',
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>API Keys</CardTitle>
        <CardDescription>
          Manage your API keys for accessing TradeWiz services
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Button onClick={handleGenerateKey} loading={loading}>
            Generate New API Key
          </Button>

          <div className="space-y-4">
            {apiKeys.map((key) => (
              <div key={key.id} className="flex items-center justify-between p-4 border rounded">
                <div>
                  <p className="font-medium">{key.name}</p>
                  <p className="text-sm text-gray-500">Created: {new Date(key.created_at).toLocaleDateString()}</p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleRevokeKey(key.id)}
                >
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}