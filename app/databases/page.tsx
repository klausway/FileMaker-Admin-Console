'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient, Database } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import { Database as DatabaseIcon, RefreshCw, Upload, Download, Play, Square, Trash2 } from 'lucide-react';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';

export default function DatabasesPage() {
  const { data: databases, loading, error, refetch: fetchDatabases } = useDataFetching({
    fetchFn: async () => {
      const response = await apiClient.getDatabases();
      return Array.isArray(response.response) ? response.response : [];
    },
  });

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title="Databases"
          description="Manage your FileMaker databases"
          actions={
            <div className="flex gap-2">
            <label className="flex items-center gap-2 px-4 py-2 bg-green-600 dark:bg-green-700 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 cursor-pointer transition-colors">
              <Upload className="h-5 w-5" />
              <span>Upload</span>
              <input
                type="file"
                className="hidden"
                accept=".fmp12,.fmp7"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    try {
                      // Prompt for destination path
                      const destPath = prompt('Enter destination path (e.g., Databases/myfile.fmp12):', `Databases/${file.name}`);
                      if (!destPath) {
                        e.target.value = '';
                        return;
                      }
                      await apiClient.uploadDB(file, destPath);
                      await fetchDatabases();
                      alert('Database uploaded successfully');
                    } catch (err: any) {
                      alert(getErrorMessage(err.response?.data?.messages || []));
                    }
                    e.target.value = '';
                  }
                }}
              />
            </label>
              <button
                onClick={fetchDatabases}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 dark:bg-primary-500 text-white rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 transition-colors"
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
        ) : !databases || databases.length === 0 ? (
          <EmptyState icon={DatabaseIcon} message="No databases found" />
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Path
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
                {databases.map((db, index) => (
                  <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <DatabaseIcon className="h-5 w-5 text-primary-600 dark:text-primary-400 mr-2" />
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {db.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {db.path}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          db.status === 'NORMAL' || db.status === 'open' || db.status === 'OPENED'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                            : db.status === 'CLOSED' || db.status === 'closed'
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                        }`}
                      >
                        {db.status || 'unknown'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        {db.id && (
                          <>
                            <button
                              onClick={async () => {
                                try {
                                  await apiClient.databaseAction(db.id, 'OPENED');
                                  await fetchDatabases();
                                } catch (err: any) {
                                  alert(getErrorMessage(err.response?.data?.messages || []));
                                }
                              }}
                              className="text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300"
                              title="Open"
                            >
                              <Play className="h-4 w-4" />
                            </button>
                            <button
                              onClick={async () => {
                                try {
                                  await apiClient.databaseAction(db.id, 'CLOSED');
                                  await fetchDatabases();
                                } catch (err: any) {
                                  alert(getErrorMessage(err.response?.data?.messages || []));
                                }
                              }}
                              className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300"
                              title="Close"
                            >
                              <Square className="h-4 w-4" />
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`Are you sure you want to download ${db.name}?`)) {
                                  try {
                                    const blob = await apiClient.downloadDB(db.id);
                                    const url = window.URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = db.name;
                                    document.body.appendChild(a);
                                    a.click();
                                    window.URL.revokeObjectURL(url);
                                    document.body.removeChild(a);
                                  } catch (err: any) {
                                    alert(getErrorMessage(err.response?.data?.messages || []));
                                  }
                                }
                              }}
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300"
                              title="Download"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`Are you sure you want to remove ${db.name}?`)) {
                                  try {
                                    await apiClient.removeDB(db.id);
                                    await fetchDatabases();
                                  } catch (err: any) {
                                    alert(getErrorMessage(err.response?.data?.messages || []));
                                  }
                                }
                              }}
                              className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                              title="Remove"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
