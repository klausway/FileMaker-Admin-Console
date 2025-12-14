'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient, Client } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import { Users, RefreshCw, MessageSquare, Power, Send } from 'lucide-react';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';

export default function ClientsPage() {
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showMessageDialog, setShowMessageDialog] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');

  const { data: clients, loading, error, refetch: fetchClients } = useDataFetching({
    fetchFn: async () => {
      const response = await apiClient.getClients();
      return Array.isArray(response.response) ? response.response : [];
    },
  });

  const handleDisconnect = async (clientId: number) => {
    if (!confirm('Are you sure you want to disconnect this client?')) {
      return;
    }

    try {
      setActionLoading(String(clientId));
      await apiClient.disconnectClient(clientId);
      await fetchClients();
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendMessage = async (clientId: number) => {
    if (!messageText.trim()) {
      alert('Please enter a message');
      return;
    }

    try {
      setActionLoading(String(clientId));
      await apiClient.sendMessage(clientId, messageText);
      setShowMessageDialog(null);
      setMessageText('');
      alert('Message sent successfully');
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title="Clients"
          description="Manage connected FileMaker clients"
          actions={
            <button
              onClick={fetchClients}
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
        ) : !clients || clients.length === 0 ? (
          <EmptyState icon={Users} message="No clients connected" />
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Address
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
                {clients.map((client, index) => (
                  <tr key={client.id || index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Users className="h-5 w-5 text-primary-600 dark:text-primary-400 mr-2" />
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {client.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {client.address || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          client.status === 'NORMAL' || client.status === 'connected'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                        }`}
                      >
                        {client.status || 'unknown'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {client.id && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setShowMessageDialog(client.id!)}
                            className="inline-flex items-center gap-1 px-3 py-1 text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300"
                            title="Send Message"
                          >
                            <MessageSquare className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDisconnect(client.id!)}
                            disabled={actionLoading === String(client.id)}
                            className="inline-flex items-center gap-1 px-3 py-1 text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 disabled:opacity-50"
                            title="Disconnect"
                          >
                            <Power className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {showMessageDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-md w-full mx-4 border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Send Message to Client</h3>
              <textarea
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent mb-4 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
                rows={4}
                placeholder="Enter your message..."
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowMessageDialog(null);
                    setMessageText('');
                  }}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSendMessage(Number(showMessageDialog))}
                  disabled={actionLoading === showMessageDialog || !messageText.trim()}
                  className="px-4 py-2 bg-primary-600 dark:bg-primary-500 text-white rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 transition-colors flex items-center gap-2"
                >
                  <Send className="h-4 w-4" />
                  <span>Send</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
