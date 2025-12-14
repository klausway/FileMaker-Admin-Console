'use client';

import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { Shield, RefreshCw } from 'lucide-react';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import PageHeader from '@/components/PageHeader';

export default function ExternalAuthPage() {
  const { data: extGroup, loading, error, refetch: fetchExtGroup } = useDataFetching({
    fetchFn: async () => {
      try {
        const response = await apiClient.getExtGroup();
        return response.response;
      } catch (err: any) {
        // Handle 404 gracefully - endpoint may not exist on all servers
        if (err.response?.status === 404) {
          return null;
        }
        throw err;
      }
    },
  });

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title={
            <span className="flex items-center gap-2">
              <Shield className="h-8 w-8" />
              External Authentication
            </span>
          }
          description="Configure external authentication providers"
          actions={
            <button
              onClick={fetchExtGroup}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 dark:bg-primary-500 text-white rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          }
        />

        <ErrorMessage message={error || ''} />

        {loading ? (
          <LoadingSpinner size="md" className="py-12" />
        ) : extGroup ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">External Group Configuration</h2>
            <pre className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg overflow-auto text-sm text-gray-900 dark:text-gray-100">
              {JSON.stringify(extGroup, null, 2)}
            </pre>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              Provider configuration (Amazon, Google, Microsoft, Apple ID, Custom OAuth) coming soon.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
            <p className="text-gray-600 dark:text-gray-400">
              External authentication configuration is not available on this server.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
