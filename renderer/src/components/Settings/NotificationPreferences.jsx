import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Alert } from 'react-bootstrap';
import { useSupabaseClient, useUser } from '@supabase/auth-helpers-react';

export const NotificationPreferences = () => {
  const supabase = useSupabaseClient();
  const user = useUser();
  const [preferences, setPreferences] = useState({
    analysis: {
      completed: true,
      failed: true,
      threshold: true
    },
    system: {
      maintenance: true,
      updates: true,
      security: true
    },
    alerts: {
      quota: true,
      apiKeys: true,
      performance: true
    },
    channels: {
      email: true,
      browser: true,
      desktop: false
    }
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user) {
      loadPreferences();
    }
  }, [user]);

  const loadPreferences = async () => {
    try {
      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      if (data) {
        setPreferences(data.preferences);
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase
        .from('notification_preferences')
        .upsert({
          user_id: user.id,
          preferences,
          updated_at: new Date()
        });

      if (error) throw error;
      setMessage('Preferences updated successfully');
    } catch (error) {
      console.error('Error updating preferences:', error);
      setMessage('Error updating preferences');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (category, setting) => (e) => {
    setPreferences(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [setting]: e.target.checked
      }
    }));
  };

  return (
    <Card>
      <Card.Header>Notification Preferences</Card.Header>
      <Card.Body>
        {message && <Alert variant="info">{message}</Alert>}
        <Form onSubmit={handleSubmit}>
          <h5 className="mb-3">Analysis Notifications</h5>
          <Form.Group className="mb-3">
            <Form.Check
              type="checkbox"
              label="Analysis Completed"
              checked={preferences.analysis.completed}
              onChange={handleChange('analysis', 'completed')}
            />
            <Form.Check
              type="checkbox"
              label="Analysis Failed"
              checked={preferences.analysis.failed}
              onChange={handleChange('analysis', 'failed')}
            />
            <Form.Check
              type="checkbox"
              label="Threshold Alerts"
              checked={preferences.analysis.threshold}
              onChange={handleChange('analysis', 'threshold')}
            />
          </Form.Group>

          <h5 className="mb-3">System Notifications</h5>
          <Form.Group className="mb-3">
            <Form.Check
              type="checkbox"
              label="Maintenance Updates"
              checked={preferences.system.maintenance}
              onChange={handleChange('system', 'maintenance')}
            />
            <Form.Check
              type="checkbox"
              label="System Updates"
              checked={preferences.system.updates}
              onChange={handleChange('system', 'updates')}
            />
            <Form.Check
              type="checkbox"
              label="Security Alerts"
              checked={preferences.system.security}
              onChange={handleChange('system', 'security')}
            />
          </Form.Group>

          <h5 className="mb-3">Resource Alerts</h5>
          <Form.Group className="mb-3">
            <Form.Check
              type="checkbox"
              label="Quota Usage"
              checked={preferences.alerts.quota}
              onChange={handleChange('alerts', 'quota')}
            />
            <Form.Check
              type="checkbox"
              label="API Key Alerts"
              checked={preferences.alerts.apiKeys}
              onChange={handleChange('alerts', 'apiKeys')}
            />
            <Form.Check
              type="checkbox"
              label="Performance Alerts"
              checked={preferences.alerts.performance}
              onChange={handleChange('alerts', 'performance')}
            />
          </Form.Group>

          <h5 className="mb-3">Notification Channels</h5>
          <Form.Group className="mb-3">
            <Form.Check
              type="checkbox"
              label="Email Notifications"
              checked={preferences.channels.email}
              onChange={handleChange('channels', 'email')}
            />
            <Form.Check
              type="checkbox"
              label="Browser Notifications"
              checked={preferences.channels.browser}
              onChange={handleChange('channels', 'browser')}
            />
            <Form.Check
              type="checkbox"
              label="Desktop Notifications"
              checked={preferences.channels.desktop}
              onChange={handleChange('channels', 'desktop')}
            />
          </Form.Group>

          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save Preferences'}
          </Button>
        </Form>
      </Card.Body>
    </Card>
  );
};