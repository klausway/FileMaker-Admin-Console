'use client';

import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { Globe, RefreshCw, Server } from 'lucide-react';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';

export default function WebPublishingPage() {
  const { data: wpeList, loading, error, refetch: fetchWPEList } = useDataFetching({
    fetchFn: async () => {
      try {
        const response = await apiClient.listWPEConfig();
        return Array.isArray(response.response) ? response.response : [];
      } catch (err: any) {
        // Handle 404 gracefully - endpoint may not exist on all servers
        if (err.response?.status === 404) {
          return [];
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
              <Globe className="h-8 w-8" />
              Web Publishing Engine
            </span>
          }
          description="Manage Web Publishing Engine instances"
          actions={
            <button
              onClick={fetchWPEList}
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
        ) : !wpeList || wpeList.length === 0 ? (
          <EmptyState icon={Globe} message="No Web Publishing Engine instances found" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wpeList.map((wpe, index) => (
              <div key={index} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-4">
                  <Server className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    WPE {wpe.id || index + 1}
                  </h3>
                </div>
                <pre className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg overflow-auto text-xs text-gray-900 dark:text-gray-100">
                  {JSON.stringify(wpe, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
