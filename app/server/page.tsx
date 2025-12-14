'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import { Server, RefreshCw, CheckCircle, Save, Edit } from 'lucide-react';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import PageHeader from '@/components/PageHeader';

export default function ServerPage() {
  const [serverStatus, setServerStatus] = useState<any>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const [contactInfo, setContactInfo] = useState<any>(null);
  const [securityConfig, setSecurityConfig] = useState<any>(null);
  const [generalConfig, setGeneralConfig] = useState<any>(null);
  const [adminRoles, setAdminRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchServerInfo = async () => {
    try {
      setLoading(true);
      setError(null);
      const [statusRes, metadataRes, contactRes, securityRes, generalRes, rolesRes] = await Promise.all([
        apiClient.getServerStatus(),
        apiClient.getServerMetadata(),
        apiClient.getContactInformation().catch(() => ({ response: null })),
        apiClient.getSecurityConfig().catch(() => ({ response: null })),
        apiClient.getGeneralConfig().catch(() => ({ response: null })),
        apiClient.getAdminRolesList().catch(() => ({ response: [] })),
      ]);
      setServerStatus(statusRes.response);
      setMetadata(metadataRes.response);
      setContactInfo(contactRes.response);
      setSecurityConfig(securityRes.response);
      setGeneralConfig(generalRes.response);
      setAdminRoles(Array.isArray(rolesRes.response) ? rolesRes.response : []);
    } catch (err: any) {
      setError(getErrorMessage(err.response?.data?.messages || []));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServerInfo();
  }, []);

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title="Server"
          description="Server information and status"
          actions={
            <button
              onClick={fetchServerInfo}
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
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <Server className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                  Server Information
                </h2>
                <dl className="space-y-3">
                  <div>
                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Server Name</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                      {metadata?.serverName || 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Version</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                      {metadata?.version || 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Build Number</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                      {metadata?.buildNumber || 'N/A'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <CheckCircle className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                  Server Status
                </h2>
                <dl className="space-y-3">
                  <div>
                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</dt>
                    <dd className="mt-1">
                      <span
                        className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                          serverStatus?.status === 'running'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                            : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                        }`}
                      >
                        {serverStatus?.status || 'Unknown'}
                      </span>
                    </dd>
                  </div>
                  {serverStatus && Object.entries(serverStatus).map(([key, value]) => {
                    if (key === 'status') return null;
                    return (
                      <div key={key}>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          {key.charAt(0).toUpperCase() + key.slice(1)}
                        </dt>
                        <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                          {String(value) || 'N/A'}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            </div>

            {contactInfo && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Contact Information</h2>
                <pre className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg overflow-auto text-sm text-gray-900 dark:text-gray-100">
                  {JSON.stringify(contactInfo, null, 2)}
                </pre>
              </div>
            )}

            {securityConfig && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Security Configuration</h2>
                <pre className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg overflow-auto text-sm text-gray-900 dark:text-gray-100">
                  {JSON.stringify(securityConfig, null, 2)}
                </pre>
              </div>
            )}

            {generalConfig && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">General Configuration</h2>
                <pre className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg overflow-auto text-sm text-gray-900 dark:text-gray-100">
                  {JSON.stringify(generalConfig, null, 2)}
                </pre>
              </div>
            )}

            {adminRoles.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Admin Roles</h2>
                <div className="space-y-2">
                  {adminRoles.map((role, index) => (
                    <div key={index} className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <pre className="text-sm text-gray-900 dark:text-gray-100">{JSON.stringify(role, null, 2)}</pre>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
