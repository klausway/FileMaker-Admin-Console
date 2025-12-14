'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import { Bell, RefreshCw, Save, ToggleLeft, ToggleRight } from 'lucide-react';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import PageHeader from '@/components/PageHeader';

export default function NotificationsPage() {
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: config, loading, error, refetch: fetchConfig } = useDataFetching({
    fetchFn: async () => {
      try {
        const [configRes] = await Promise.all([
          apiClient.getNotificationsConfig(),
          // Note: toggleEmailNotifications is a PATCH, so we can't use it to get state
          // We'll just get the config and assume email is disabled if not present
        ]);
        return configRes.response;
      } catch (err: any) {
        // Handle 404 gracefully - endpoint may not exist on all servers
        if (err.response?.status === 404) {
          return null;
        }
        throw err;
      }
    },
  });

  const handleToggleEmail = async (enabled: boolean) => {
    try {
      setSaving(true);
      await apiClient.toggleEmailNotifications(enabled);
      setEmailEnabled(enabled);
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!config) return;
    try {
      setSaving(true);
      await apiClient.updateNotificationsConfig(config);
      alert('Configuration saved successfully');
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title={
            <span className="flex items-center gap-2">
              <Bell className="h-8 w-8" />
              Notifications
            </span>
          }
          description="Configure email and system notifications"
          actions={
            <div className="flex gap-2">
              <button
                onClick={fetchConfig}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 dark:bg-primary-500 text-white rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !config}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 dark:bg-green-700 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 disabled:opacity-50 transition-colors"
              >
                <Save className="h-5 w-5" />
                <span>Save</span>
              </button>
            </div>
          }
        />

        <ErrorMessage message={error || ''} />

        {loading ? (
          <LoadingSpinner size="md" className="py-12" />
        ) : (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Email Notifications</h2>
                <button
                  onClick={() => handleToggleEmail(!emailEnabled)}
                  disabled={saving}
                  className="text-primary-600 dark:text-primary-400 hover:text-primary-900 dark:hover:text-primary-300 disabled:opacity-50"
                >
                  {emailEnabled ? (
                    <ToggleRight className="h-6 w-6" />
                  ) : (
                    <ToggleLeft className="h-6 w-6" />
                  )}
                </button>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {emailEnabled ? 'Email notifications are enabled' : 'Email notifications are disabled'}
              </p>
            </div>

            {config && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Notification Configuration</h2>
                <pre className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg overflow-auto text-sm text-gray-900 dark:text-gray-100">
                  {JSON.stringify(config, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
