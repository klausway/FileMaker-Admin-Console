'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import { Plug, RefreshCw, ToggleLeft, ToggleRight } from 'lucide-react';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';

export default function PluginsPage() {
  const { data: plugins, loading, error, refetch: fetchPlugins } = useDataFetching({
    fetchFn: async () => {
      try {
        const response = await apiClient.getPlugins();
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

  const handleToggle = async (pluginName: string, enabled: boolean) => {
    try {
      await apiClient.togglePlugin(pluginName, enabled);
      await fetchPlugins();
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title={
            <span className="flex items-center gap-2">
              <Plug className="h-8 w-8" />
              Plugins
            </span>
          }
          description="Manage FileMaker Server plugins"
          actions={
            <button
              onClick={fetchPlugins}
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
        ) : !plugins || plugins.length === 0 ? (
          <EmptyState icon={Plug} message="No plugins found or plugin management is not available on this server" />
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Plugin Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {plugins.map((plugin, index) => {
                  const pluginName = plugin.name || plugin.pluginName || `Plugin ${index + 1}`;
                  const enabled = plugin.enabled !== false;
                  return (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Plug className="h-5 w-5 text-primary-600 dark:text-primary-400 mr-2" />
                          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{pluginName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            enabled 
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' 
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                          }`}
                        >
                          {enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <button
                          onClick={() => handleToggle(pluginName, !enabled)}
                          className="text-primary-600 dark:text-primary-400 hover:text-primary-900 dark:hover:text-primary-300"
                        >
                          {enabled ? (
                            <ToggleRight className="h-6 w-6" />
                          ) : (
                            <ToggleLeft className="h-6 w-6" />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
