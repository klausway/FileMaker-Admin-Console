'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import { FileText, RefreshCw, Upload, Trash2 } from 'lucide-react';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';

export default function CertificatesPage() {
  const { data: certInfo, loading, error, refetch: fetchCertInfo } = useDataFetching({
    fetchFn: async () => {
      try {
        const response = await apiClient.getCertificateInfo();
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

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      await apiClient.importCertificate(file);
      await fetchCertInfo();
      alert('Certificate imported successfully');
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    } finally {
      event.target.value = '';
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete the certificate?')) {
      return;
    }
    try {
      await apiClient.deleteCertificate();
      await fetchCertInfo();
      alert('Certificate deleted successfully');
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
              <FileText className="h-8 w-8" />
              Certificates
            </span>
          }
          description="Manage SSL/TLS certificates"
          actions={
            <div className="flex gap-2">
              <button
                onClick={fetchCertInfo}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 dark:bg-primary-500 text-white rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <label className="flex items-center gap-2 px-4 py-2 bg-green-600 dark:bg-green-700 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 cursor-pointer transition-colors">
                <Upload className="h-5 w-5" />
                <span>Import Certificate</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={handleImport}
                  accept=".pem,.crt,.cer,.p12,.pfx"
                />
              </label>
              {certInfo && (
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 dark:bg-red-700 text-white rounded-lg hover:bg-red-700 dark:hover:bg-red-600 transition-colors"
                >
                  <Trash2 className="h-5 w-5" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          }
        />

        <ErrorMessage message={error || ''} />

        {loading ? (
          <LoadingSpinner size="md" className="py-12" />
        ) : certInfo ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Certificate Information</h2>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(certInfo).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase())}
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100 break-all">
                    {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <EmptyState icon={FileText} message="No certificate information available or certificate management is not available on this server" />
        )}
      </div>
    </Layout>
  );
}
