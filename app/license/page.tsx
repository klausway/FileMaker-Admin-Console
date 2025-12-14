'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import { Key, RefreshCw, Upload, RefreshCcw } from 'lucide-react';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';

export default function LicensePage() {
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const { data: licenseInfo, loading, error, refetch: fetchLicenseInfo } = useDataFetching({
    fetchFn: async () => {
      const response = await apiClient.getLicenseInfo();
      return response.response;
    },
  });

  const handleSyncUp = async () => {
    try {
      setActionLoading('sync');
      await apiClient.syncUpLicense();
      await fetchLicenseInfo();
      alert('License synchronized successfully');
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    } finally {
      setActionLoading(null);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setActionLoading('import');
      // Read file and convert to base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const base64Content = (e.target?.result as string)?.split(',')[1] || e.target?.result as string;
          await apiClient.importLicense(base64Content);
          await fetchLicenseInfo();
          alert('License imported successfully');
        } catch (err: any) {
          alert(getErrorMessage(err.response?.data?.messages || []));
        } finally {
          setActionLoading(null);
          event.target.value = '';
        }
      };
      reader.onerror = () => {
        alert('Failed to read license file');
        setActionLoading(null);
        event.target.value = '';
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
      setActionLoading(null);
      event.target.value = '';
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title="License"
          description="Manage FileMaker Server license"
          actions={
            <div className="flex gap-2">
              <button
                onClick={fetchLicenseInfo}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 dark:bg-primary-500 text-white rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <label className="flex items-center gap-2 px-4 py-2 bg-green-600 dark:bg-green-700 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 cursor-pointer transition-colors">
                <Upload className="h-5 w-5" />
                <span>Import License</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={handleImport}
                  accept=".fmsl"
                  disabled={actionLoading === 'import'}
                />
              </label>
              <button
                onClick={handleSyncUp}
                disabled={actionLoading === 'sync'}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 transition-colors"
              >
                <RefreshCcw className={`h-5 w-5 ${actionLoading === 'sync' ? 'animate-spin' : ''}`} />
                <span>Sync Up</span>
              </button>
            </div>
          }
        />

        <ErrorMessage message={error || ''} />

        {loading ? (
          <LoadingSpinner size="md" className="py-12" />
        ) : licenseInfo ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
              <Key className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              License Information
            </h2>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(licenseInfo).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase())}
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                    {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <EmptyState icon={Key} message="No license information available" />
        )}
      </div>
    </Layout>
  );
}
