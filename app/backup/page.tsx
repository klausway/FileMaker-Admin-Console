'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import { Cloud, RefreshCw, ToggleLeft, ToggleRight, X } from 'lucide-react';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import PageHeader from '@/components/PageHeader';

export default function BackupPage() {
  const { data: backupData, loading, error, refetch: fetchBackupInfo } = useDataFetching({
    fetchFn: async () => {
      const [foldersRes, parallelRes] = await Promise.all([
        apiClient.getCurrentFolderSettings().catch(() => ({ response: {} })),
        apiClient.getParallelBackup().catch(() => ({ response: { enabled: false } })),
      ]);
      return {
        folderSettings: foldersRes.response,
        progressiveBackup: false, // No GET endpoint available
        parallelBackup: parallelRes.response?.enabled || false,
      };
    },
  });

  const handleToggleProgressive = async (enabled: boolean) => {
    try {
      await apiClient.toggleProgressiveBackups(enabled);
      await fetchBackupInfo();
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    }
  };

  const handleToggleParallel = async (enabled: boolean) => {
    try {
      await apiClient.setParallelBackup(enabled);
      await fetchBackupInfo();
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    }
  };

  const handleCancelBackup = async () => {
    if (!confirm('Are you sure you want to cancel the current backup?')) {
      return;
    }
    try {
      await apiClient.cancelBackup();
      alert('Backup cancelled');
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    }
  };

  const folderSettings = backupData?.folderSettings;
  const progressiveBackup = backupData?.progressiveBackup;
  const parallelBackup = backupData?.parallelBackup;

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title={
            <span className="flex items-center gap-2">
              <Cloud className="h-8 w-8" />
              Backup Configuration
            </span>
          }
          description="Manage backup settings and paths"
          <div className="flex gap-2">
            <button
              onClick={handleCancelBackup}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <X className="h-5 w-5" />
              <span>Cancel Backup</span>
            </button>
            <button
              onClick={fetchBackupInfo}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
          }
        />

        <ErrorMessage message={error || ''} />

        {loading ? (
          <LoadingSpinner size="md" className="py-12" />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Progressive Backups</h2>
                  <button
                    onClick={() => handleToggleProgressive(!progressiveBackup)}
                    className="text-primary-600 hover:text-primary-900"
                  >
                    {progressiveBackup ? (
                      <ToggleRight className="h-6 w-6" />
                    ) : (
                      <ToggleLeft className="h-6 w-6" />
                    )}
                  </button>
                </div>
                <p className="text-sm text-gray-600">
                  {progressiveBackup ? 'Progressive backups are enabled' : 'Progressive backups are disabled'}
                </p>
              </div>

              <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Parallel Backup</h2>
                  <button
                    onClick={() => handleToggleParallel(!parallelBackup)}
                    className="text-primary-600 hover:text-primary-900"
                  >
                    {parallelBackup ? (
                      <ToggleRight className="h-6 w-6" />
                    ) : (
                      <ToggleLeft className="h-6 w-6" />
                    )}
                  </button>
                </div>
                <p className="text-sm text-gray-600">
                  {parallelBackup ? 'Parallel backup is enabled' : 'Parallel backup is disabled'}
                </p>
              </div>
            </div>

            {folderSettings && Object.keys(folderSettings).length > 0 && (
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Folder Settings</h2>
                <pre className="bg-gray-50 p-4 rounded-lg overflow-auto text-sm">
                  {JSON.stringify(folderSettings, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
