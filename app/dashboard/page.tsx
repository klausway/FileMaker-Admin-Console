'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { getErrorMessage } from '@/lib/utils';
import {
  Database,
  Users,
  Server,
  Activity,
  CheckCircle,
  AlertCircle,
  Calendar,
  Key,
  Code,
} from 'lucide-react';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import PageHeader from '@/components/PageHeader';

interface DashboardStats {
  databases: number;
  clients: number;
  serverStatus: string;
  serverName: string;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    databases: 0,
    clients: 0,
    serverStatus: 'unknown',
    serverName: 'FileMaker Server',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [databasesRes, clientsRes, serverRes, metadataRes] = await Promise.all([
          apiClient.getDatabases().catch(() => ({ response: [], messages: [] })),
          apiClient.getClients().catch(() => ({ response: [], messages: [] })),
          apiClient.getServerStatus().catch(() => ({ response: {}, messages: [] })),
          apiClient.getServerMetadata().catch(() => ({ response: {}, messages: [] })),
        ]);

        // Determine server status
        // If we successfully got responses from the API, the server is clearly running
        const rawStatus = serverRes.response?.status || '';
        const statusLower = String(rawStatus).toLowerCase();
        
        // Server is running if:
        // 1. Status explicitly says running/active/online
        // 2. OR we successfully got data from API calls (which means server is responding)
        const hasSuccessfulResponse = databasesRes.response !== undefined || 
                                      clientsRes.response !== undefined || 
                                      metadataRes.response !== undefined;
        
        const isRunning = statusLower.includes('running') || 
                         statusLower === 'active' || 
                         statusLower === 'online' ||
                         (hasSuccessfulResponse && rawStatus && !statusLower.includes('stop') && !statusLower.includes('down')) ||
                         (hasSuccessfulResponse && !rawStatus); // If we got data but no status field, assume running

        setStats({
          databases: Array.isArray(databasesRes.response) ? databasesRes.response.length : 0,
          clients: Array.isArray(clientsRes.response) ? clientsRes.response.length : 0,
          serverStatus: isRunning ? 'running' : (rawStatus || 'unknown'),
          serverName: metadataRes.response?.serverName || 'FileMaker Server',
        });
      } catch (err: any) {
        setError(getErrorMessage(err.response?.data?.messages || []));
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const statCards = [
    {
      title: 'Databases',
      value: stats.databases,
      icon: Database,
      color: 'bg-blue-500',
    },
    {
      title: 'Active Clients',
      value: stats.clients,
      icon: Users,
      color: 'bg-green-500',
    },
    {
      title: 'Server Status',
      value: stats.serverStatus === 'running' ? 'Running' : (stats.serverStatus || 'Unknown'),
      icon: stats.serverStatus === 'running' ? CheckCircle : AlertCircle,
      color: stats.serverStatus === 'running' ? 'bg-green-500' : 'bg-red-500',
    },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title="Dashboard"
          description="Overview of your FileMaker Server"
        />

        <ErrorMessage message={error || ''} />

        {loading ? (
          <LoadingSpinner size="md" className="py-12" />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {statCards.map((stat) => (
                <div
                  key={stat.title}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{stat.title}</p>
                      <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">{stat.value}</p>
                    </div>
                    <div className={`${stat.color} p-3 rounded-lg`}>
                      <stat.icon className="h-6 w-6 text-white" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Link
                  href="/databases"
                  className="flex items-center gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Database className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  <span className="font-medium text-gray-900 dark:text-gray-100">Manage Databases</span>
                </Link>
                <Link
                  href="/clients"
                  className="flex items-center gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Users className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  <span className="font-medium text-gray-900 dark:text-gray-100">View Clients</span>
                </Link>
                <Link
                  href="/schedules"
                  className="flex items-center gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Calendar className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  <span className="font-medium text-gray-900 dark:text-gray-100">Schedules</span>
                </Link>
                <Link
                  href="/license"
                  className="flex items-center gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Key className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  <span className="font-medium text-gray-900 dark:text-gray-100">License</span>
                </Link>
                <Link
                  href="/server"
                  className="flex items-center gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Server className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  <span className="font-medium text-gray-900 dark:text-gray-100">Server Configuration</span>
                </Link>
                <Link
                  href="/services"
                  className="flex items-center gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Code className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  <span className="font-medium text-gray-900 dark:text-gray-100">Services</span>
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
