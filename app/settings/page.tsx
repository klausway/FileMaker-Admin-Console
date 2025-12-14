'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import { Settings as SettingsIcon, RefreshCw, ToggleLeft, ToggleRight } from 'lucide-react';
import Link from 'next/link';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import PageHeader from '@/components/PageHeader';

export default function SettingsPage() {
  const { data: settings, loading, error, refetch: fetchSettings } = useDataFetching({
    fetchFn: async () => {
      const [serverDiscovery, authenticatedStream, certRevocation, persistentCache, blockNewUsers, httpsTunneling] = await Promise.all([
        apiClient.toggleServerDiscovery(false).catch(() => ({ response: { enabled: false } })),
        apiClient.getAuthenticatedStream().catch(() => ({ response: { enabled: false } })),
        apiClient.getAllowCertRevocationUnknown().catch(() => ({ response: { allowed: false } })),
        apiClient.getPersistentCache().catch(() => ({ response: { enabled: false } })),
        apiClient.getBlockNewUsers().catch(() => ({ response: { enabled: false } })),
        apiClient.getHTTPSTunneling().catch(() => ({ response: { enabled: false } })),
      ]);

      return {
        serverDiscovery: serverDiscovery.response?.enabled || false,
        authenticatedStream: authenticatedStream.response?.enabled || false,
        certRevocation: certRevocation.response?.allowed || false,
        persistentCache: persistentCache.response?.enabled || false,
        blockNewUsers: blockNewUsers.response?.enabled || false,
        httpsTunneling: httpsTunneling.response?.enabled || false,
      };
    },
  });

  const handleToggle = async (setting: string, value: boolean) => {
    try {
      switch (setting) {
        case 'serverDiscovery':
          await apiClient.toggleServerDiscovery(value);
          break;
        case 'authenticatedStream':
          await apiClient.setAuthenticatedStream(value);
          break;
        case 'certRevocation':
          await apiClient.setAllowCertRevocationUnknown(value);
          break;
        case 'persistentCache':
          await apiClient.setPersistentCache(value);
          break;
        case 'blockNewUsers':
          await apiClient.setBlockNewUsers(value);
          break;
        case 'httpsTunneling':
          await apiClient.setHTTPSTunneling(value);
          break;
      }
      await fetchSettings(); // Refetch to get updated state
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    }
  };

  const settingItems = [
    { key: 'serverDiscovery', label: 'Server Discovery', description: 'Allow server discovery on the network' },
    { key: 'authenticatedStream', label: 'Authenticated Stream', description: 'Enable authenticated streaming' },
    { key: 'certRevocation', label: 'Allow Certificate Revocation Unknown', description: 'Allow certificates with unknown revocation status' },
    { key: 'persistentCache', label: 'Persistent Cache', description: 'Enable persistent caching' },
    { key: 'blockNewUsers', label: 'Block New Users', description: 'Prevent new users from connecting' },
    { key: 'httpsTunneling', label: 'HTTPS Tunneling', description: 'Enable HTTPS tunneling' },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title={
            <span className="flex items-center gap-2">
              <SettingsIcon className="h-8 w-8" />
              Settings
            </span>
          }
          description="Configure server settings and preferences"
          actions={
            <button
              onClick={fetchSettings}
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
        ) : settings ? (
          <div className="space-y-4">
            {settingItems.map((item) => (
              <div key={item.key} className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{item.label}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{item.description}</p>
                  </div>
                  <button
                    onClick={() => handleToggle(item.key, !settings[item.key])}
                    className="text-primary-600 dark:text-primary-400 hover:text-primary-900 dark:hover:text-primary-300"
                  >
                    {settings[item.key] ? (
                      <ToggleRight className="h-6 w-6" />
                    ) : (
                      <ToggleLeft className="h-6 w-6" />
                    )}
                  </button>
                </div>
              </div>
            ))}

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <p className="text-sm text-blue-800 dark:text-blue-300">
                <strong>Note:</strong> For more detailed configuration, visit the specific pages:
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li><Link href="/server" className="underline hover:text-blue-600 dark:hover:text-blue-400">Server Configuration</Link></li>
                  <li><Link href="/services" className="underline hover:text-blue-600 dark:hover:text-blue-400">Service Settings</Link></li>
                  <li><Link href="/backup" className="underline hover:text-blue-600 dark:hover:text-blue-400">Backup Settings</Link></li>
                  <li><Link href="/external-auth" className="underline hover:text-blue-600 dark:hover:text-blue-400">External Authentication</Link></li>
                </ul>
              </p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
