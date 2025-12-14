'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import { Code, RefreshCw, Save } from 'lucide-react';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';

export default function PHPServicePage() {
  const [saving, setSaving] = useState(false);

  const { data: config, loading, error, refetch: fetchConfig } = useDataFetching({
    fetchFn: async () => {
      const response = await apiClient.getPHPConfig();
      return response.response;
    },
  });

  const handleSave = async () => {
    if (!config) return;
    try {
      setSaving(true);
      await apiClient.updatePHPConfig(config);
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
              <Code className="h-8 w-8" />
              PHP/CWP Configuration
            </span>
          }
          description="Configure PHP and Custom Web Publishing settings"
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
        ) : config ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
            <pre className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg overflow-auto text-sm text-gray-900 dark:text-gray-100">
              {JSON.stringify(config, null, 2)}
            </pre>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              Configuration editor coming soon. For now, use the API directly or FileMaker Admin Console.
            </p>
          </div>
        ) : (
          <EmptyState icon={Code} message="No configuration available" />
        )}
      </div>
    </Layout>
  );
}
