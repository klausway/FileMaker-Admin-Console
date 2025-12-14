'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient, Database, Schedule, Client } from '@/lib/api-client';
import { FileText, Download, RefreshCw, Server, Database as DatabaseIcon, Calendar, Cloud, Users } from 'lucide-react';
import jsPDF from 'jspdf';
import { formatDate, formatBytes, getErrorMessage } from '@/lib/utils';
import {
  getScheduleType,
  getFrequencyDescription,
  extractDatabaseName,
} from '@/lib/schedule-utils';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import PageHeader from '@/components/PageHeader';

interface SummaryData {
  server: {
    metadata: any;
    status: any;
    contact: any;
  };
  databases: Database[];
  schedules: Schedule[];
  clients: Client[];
  backup: {
    folderSettings: any;
    progressiveBackup: boolean;
    parallelBackup: boolean;
  };
  generatedAt: string;
}

export default function SummaryPage() {
  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const fetchSummaryData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [
        metadataRes,
        statusRes,
        databasesRes,
        schedulesRes,
        clientsRes,
        contactRes,
        folderRes,
        parallelRes,
      ] = await Promise.all([
        apiClient.getServerMetadata().catch(() => ({ response: {} })),
        apiClient.getServerStatus().catch(() => ({ response: {} })),
        apiClient.getDatabases().catch(() => ({ response: [] })),
        apiClient.listSchedules().catch(() => ({ response: [] })),
        apiClient.getClients().catch(() => ({ response: [] })),
        apiClient.getContactInformation().catch(() => ({ response: null })),
        apiClient.getCurrentFolderSettings().catch(() => ({ response: {} })),
        apiClient.getParallelBackup().catch(() => ({ response: { enabled: false } })),
      ]);

      const summaryData: SummaryData = {
        server: {
          metadata: metadataRes.response || {},
          status: statusRes.response || {},
          contact: contactRes.response || null,
        },
        databases: Array.isArray(databasesRes.response) ? databasesRes.response : [],
        schedules: Array.isArray(schedulesRes.response) ? schedulesRes.response : [],
        clients: Array.isArray(clientsRes.response) ? clientsRes.response : [],
        backup: {
          folderSettings: folderRes.response || {},
          progressiveBackup: false, // No GET endpoint available for progressive backup
          parallelBackup: parallelRes.response?.enabled || false,
        },
        generatedAt: new Date().toISOString(),
      };

      setData(summaryData);
    } catch (err: any) {
      setError(getErrorMessage(err.response?.data?.messages || []));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummaryData();
  }, []);

  const exportToJSON = () => {
    if (!data) return;
    
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `filemaker-summary-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportToPDF = async () => {
    if (!data) return;
    
    try {
      setExporting(true);
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      let yPos = margin;
      const lineHeight = 7;
      const sectionSpacing = 10;

      // Helper function to add new page if needed
      const checkPageBreak = (requiredSpace: number) => {
        if (yPos + requiredSpace > pageHeight - margin) {
          pdf.addPage();
          yPos = margin;
          return true;
        }
        return false;
      };

      // Helper function to add text with word wrap
      const addText = (text: string, x: number, y: number, maxWidth: number, fontSize: number = 10) => {
        pdf.setFontSize(fontSize);
        const lines = pdf.splitTextToSize(text, maxWidth);
        pdf.text(lines, x, y);
        return lines.length * (fontSize * 0.4);
      };

      // Helper function to add table row
      const addTableRow = (cols: string[], colWidths: number[], startY: number, fontSize: number = 9) => {
        pdf.setFontSize(fontSize);
        let x = margin;
        cols.forEach((col, i) => {
          const text = String(col || 'N/A');
          const lines = pdf.splitTextToSize(text, colWidths[i] - 2);
          pdf.text(lines, x + 1, startY + (lines.length > 1 ? 3 : 4));
          x += colWidths[i];
        });
        return startY + Math.max(...cols.map((_, i) => {
          const text = String(cols[i] || 'N/A');
          return pdf.splitTextToSize(text, colWidths[i] - 2).length;
        })) * (fontSize * 0.4) + 2;
      };

      // Title
      pdf.setFontSize(20);
      pdf.setFont(undefined, 'bold');
      pdf.text('FileMaker Server Summary Report', pageWidth / 2, yPos, { align: 'center' });
      yPos += lineHeight * 1.5;

      pdf.setFontSize(10);
      pdf.setFont(undefined, 'normal');
      pdf.text(`Generated: ${new Date(data.generatedAt).toLocaleString()}`, pageWidth / 2, yPos, { align: 'center' });
      yPos += lineHeight * 2;

      // Server Information Section
      checkPageBreak(30);
      pdf.setFontSize(14);
      pdf.setFont(undefined, 'bold');
      pdf.text('Server Information', margin, yPos);
      yPos += lineHeight * 1.5;

      pdf.setFontSize(10);
      pdf.setFont(undefined, 'normal');
      const serverInfo = [
        ['Server Name', data.server.metadata?.ServerName || 'N/A'],
        ['Version', data.server.metadata?.ServerVersion || 'N/A'],
        ['Server ID', data.server.metadata?.ServerID || 'N/A'],
        ['IP Address', data.server.metadata?.ServerIPAddress || 'N/A'],
        ['Timezone', data.server.metadata?.Timezone || 'N/A'],
        ['Status', data.server.status?.status || 'N/A'],
      ];

      serverInfo.forEach(([label, value]) => {
        checkPageBreak(lineHeight);
        pdf.setFont(undefined, 'bold');
        pdf.text(`${label}:`, margin, yPos);
        pdf.setFont(undefined, 'normal');
        const valueLines = pdf.splitTextToSize(String(value), pageWidth - margin * 2 - 40);
        pdf.text(valueLines, margin + 40, yPos);
        yPos += valueLines.length * lineHeight;
      });
      yPos += sectionSpacing;

      // Databases Section
      checkPageBreak(30);
      pdf.setFontSize(14);
      pdf.setFont(undefined, 'bold');
      pdf.text(`Databases (${data.databases.length})`, margin, yPos);
      yPos += lineHeight * 1.5;

      if (data.databases.length > 0) {
        const colWidths = [60, 30, 30, 20, 25];
        const headers = ['Name', 'Status', 'Size', 'Clients', 'Encrypted'];
        
        // Table header
        checkPageBreak(15);
        pdf.setFontSize(9);
        pdf.setFont(undefined, 'bold');
        let x = margin;
        headers.forEach((header, i) => {
          pdf.rect(x, yPos - 5, colWidths[i], 6);
          pdf.text(header, x + 2, yPos - 1);
          x += colWidths[i];
        });
        yPos += 8;

        // Table rows
        data.databases.slice(0, 20).forEach((db) => {
          checkPageBreak(10);
          pdf.setFont(undefined, 'normal');
          yPos = addTableRow([
            db.name || 'N/A',
            db.status || 'N/A',
            formatBytes(db.size || 0),
            String(db.clients || 0),
            db.isEncrypted ? 'Yes' : 'No'
          ], colWidths, yPos);
          
          // Draw row border
          pdf.setDrawColor(200, 200, 200);
          pdf.line(margin, yPos - 2, pageWidth - margin, yPos - 2);
        });

        if (data.databases.length > 20) {
          checkPageBreak(lineHeight);
          pdf.setFontSize(9);
          pdf.text(`... and ${data.databases.length - 20} more databases`, margin, yPos);
          yPos += lineHeight;
        }
      } else {
        checkPageBreak(lineHeight);
        pdf.setFontSize(10);
        pdf.text('No databases found', margin, yPos);
        yPos += lineHeight;
      }
      yPos += sectionSpacing;

      // Schedules Section
      checkPageBreak(30);
      pdf.addPage();
      yPos = margin;
      pdf.setFontSize(14);
      pdf.setFont(undefined, 'bold');
      pdf.text(`Schedules (${data.schedules.length})`, margin, yPos);
      yPos += lineHeight * 1.5;

      if (data.schedules.length > 0) {
        // Helper functions for schedule parsing
        const getScheduleType = (schedule: any) => {
          if (schedule.filemakerScriptType) return 'FileMaker Script';
          if (schedule.backupType) return 'Backup';
          if (schedule.systemScriptType) return 'System Script';
          return 'Unknown';
        };

        const getFrequencyDescription = (schedule: any) => {
          if (schedule.everyndaysType) {
            const everyndays = schedule.everyndaysType;
            if (everyndays.repeatTask) {
              const { repeatFrequency, repeatInterval, endTime } = everyndays.repeatTask;
              return `Every ${repeatFrequency} ${repeatInterval.toLowerCase()}${endTime ? ` until ${endTime}` : ''}`;
            }
            return `Daily (every ${everyndays.dailyDays || 1} day(s))`;
          }
          if (schedule.weeklyType) {
            const weekly = schedule.weeklyType;
            const days = weekly.daysOfTheWeek || [];
            if (weekly.repeatTask) {
              const { repeatFrequency, repeatInterval, endTime } = weekly.repeatTask;
              return `${days.join(', ')} - Every ${repeatFrequency} ${repeatInterval.toLowerCase()}${endTime ? ` until ${endTime}` : ''}`;
            }
            return `Weekly on ${days.join(', ')}`;
          }
          return 'N/A';
        };

        const extractDatabaseName = (resource: string | undefined) => {
          if (!resource) return 'N/A';
          if (resource.startsWith('file:')) {
            return resource.replace('file:', '');
          }
          return resource;
        };

        const colWidths = [50, 35, 25, 30, 30, 40];
        const headers = ['Name', 'Type', 'Status', 'Next Run', 'Last Run', 'Frequency'];
        
        // Table header
        checkPageBreak(15);
        pdf.setFontSize(8);
        pdf.setFont(undefined, 'bold');
        let x = margin;
        headers.forEach((header, i) => {
          pdf.rect(x, yPos - 5, colWidths[i], 6);
          pdf.text(header, x + 1, yPos - 1);
          x += colWidths[i];
        });
        yPos += 8;

        // Table rows
        data.schedules.slice(0, 25).forEach((schedule: any) => {
          checkPageBreak(12);
          pdf.setFontSize(7);
          pdf.setFont(undefined, 'normal');
          
          const scheduleType = getScheduleType(schedule);
          const status = schedule.status || 'IDLE';
          const enabled = schedule.enabled !== false ? 'Enabled' : 'Disabled';
          const nextRun = schedule.nextRun ? formatDate(schedule.nextRun) : 'N/A';
          const lastRun = schedule.lastRun ? formatDate(schedule.lastRun) : 'Never';
          const frequency = getFrequencyDescription(schedule);

          yPos = addTableRow([
            schedule.name || 'Unnamed',
            scheduleType,
            `${status} / ${enabled}`,
            nextRun,
            lastRun,
            frequency
          ], colWidths, yPos);
          
          pdf.setDrawColor(200, 200, 200);
          pdf.line(margin, yPos - 2, pageWidth - margin, yPos - 2);
        });

        if (data.schedules.length > 25) {
          checkPageBreak(lineHeight);
          pdf.setFontSize(9);
          pdf.text(`... and ${data.schedules.length - 25} more schedules`, margin, yPos);
          yPos += lineHeight;
        }
      } else {
        checkPageBreak(lineHeight);
        pdf.setFontSize(10);
        pdf.text('No schedules configured', margin, yPos);
        yPos += lineHeight;
      }
      yPos += sectionSpacing;

      // Clients Section
      checkPageBreak(30);
      pdf.addPage();
      yPos = margin;
      pdf.setFontSize(14);
      pdf.setFont(undefined, 'bold');
      pdf.text(`Active Clients (${data.clients.length})`, margin, yPos);
      yPos += lineHeight * 1.5;

      if (data.clients.length > 0) {
        const colWidths = [50, 30, 40, 25];
        const headers = ['Name', 'App Type', 'IP Address', 'Status'];
        
        checkPageBreak(15);
        pdf.setFontSize(9);
        pdf.setFont(undefined, 'bold');
        let x = margin;
        headers.forEach((header, i) => {
          pdf.rect(x, yPos - 5, colWidths[i], 6);
          pdf.text(header, x + 2, yPos - 1);
          x += colWidths[i];
        });
        yPos += 8;

        data.clients.slice(0, 30).forEach((client) => {
          checkPageBreak(10);
          pdf.setFontSize(9);
          pdf.setFont(undefined, 'normal');
          yPos = addTableRow([
            client.name || 'N/A',
            (client as any).appType || 'N/A',
            client.address || 'N/A',
            client.status || 'N/A'
          ], colWidths, yPos);
          
          pdf.setDrawColor(200, 200, 200);
          pdf.line(margin, yPos - 2, pageWidth - margin, yPos - 2);
        });

        if (data.clients.length > 30) {
          checkPageBreak(lineHeight);
          pdf.setFontSize(9);
          pdf.text(`... and ${data.clients.length - 30} more clients`, margin, yPos);
          yPos += lineHeight;
        }
      } else {
        checkPageBreak(lineHeight);
        pdf.setFontSize(10);
        pdf.text('No active clients', margin, yPos);
        yPos += lineHeight;
      }
      yPos += sectionSpacing;

      // Backup Configuration
      checkPageBreak(20);
      pdf.setFontSize(14);
      pdf.setFont(undefined, 'bold');
      pdf.text('Backup Configuration', margin, yPos);
      yPos += lineHeight * 1.5;

      pdf.setFontSize(10);
      pdf.setFont(undefined, 'normal');
      checkPageBreak(lineHeight * 3);
      pdf.setFont(undefined, 'bold');
      pdf.text('Progressive Backup:', margin, yPos);
      pdf.setFont(undefined, 'normal');
      pdf.text(data.backup.progressiveBackup ? 'Enabled' : 'Disabled', margin + 50, yPos);
      yPos += lineHeight;

      pdf.setFont(undefined, 'bold');
      pdf.text('Parallel Backup:', margin, yPos);
      pdf.setFont(undefined, 'normal');
      pdf.text(data.backup.parallelBackup ? 'Enabled' : 'Disabled', margin + 50, yPos);

      pdf.save(`filemaker-summary-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (err) {
      console.error('Error exporting PDF:', err);
      alert('Failed to export PDF. Please try again.');
    } finally {
      setExporting(false);
    }
  };


  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title={
            <span className="flex items-center gap-2">
              <FileText className="h-8 w-8" />
              Server Summary Report
            </span>
          }
          description="Comprehensive overview of your FileMaker Server"
          actions={
            <div className="flex gap-2">
            <button
              onClick={fetchSummaryData}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 dark:bg-primary-500 text-white rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              onClick={exportToJSON}
              disabled={!data || loading}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 dark:bg-green-700 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 disabled:opacity-50 transition-colors"
            >
              <Download className="h-5 w-5" />
              <span>Export JSON</span>
            </button>
            <button
              onClick={exportToPDF}
              disabled={!data || loading || exporting}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 dark:bg-red-700 text-white rounded-lg hover:bg-red-700 dark:hover:bg-red-600 disabled:opacity-50 transition-colors"
            >
              <Download className="h-5 w-5" />
              <span>{exporting ? 'Exporting...' : 'Export PDF'}</span>
            </button>
          </div>
          }
        />

        <ErrorMessage message={error || ''} />

        {loading ? (
          <LoadingSpinner size="md" className="py-12" />
        ) : data ? (
          <div className="space-y-6 bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            {/* Header */}
            <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">FileMaker Server Summary Report</h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">Generated: {formatDate(data.generatedAt)}</p>
            </div>

            {/* Server Information */}
            <section>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <Server className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                Server Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Server Name</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{data.server.metadata?.ServerName || 'N/A'}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Server Version</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{data.server.metadata?.ServerVersion || 'N/A'}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Server ID</p>
                  <p className="text-sm font-mono text-gray-900 dark:text-gray-100 break-all">{data.server.metadata?.ServerID || 'N/A'}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400">IP Address</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{data.server.metadata?.ServerIPAddress || 'N/A'}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Timezone</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{data.server.metadata?.Timezone || 'N/A'}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Server Status</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{data.server.status?.status || 'N/A'}</p>
                </div>
              </div>
            </section>

            {/* Databases */}
            <section>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <DatabaseIcon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                Databases ({data.databases.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Size</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Clients</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Encrypted</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {data.databases.map((db) => (
                      <tr key={db.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">{db.name}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            db.status === 'NORMAL' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                          }`}>
                            {db.status || 'Unknown'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{formatBytes(db.size || 0)}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{db.clients || 0}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{db.isEncrypted ? 'Yes' : 'No'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Schedules */}
            <section>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <Calendar className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                Schedules ({data.schedules.length})
              </h3>
              {data.schedules.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Name</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Next Run</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Last Run</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Frequency</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Details</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {data.schedules.map((schedule: any) => {
                        const scheduleType = getScheduleType(schedule);
                        const frequency = getFrequencyDescription(schedule);
                        const scriptInfo = schedule.filemakerScriptType;
                        const backupInfo = schedule.backupType;
                        
                        const resource = scriptInfo?.resource || 
                                       backupInfo?.resource || 
                                       schedule.systemScriptType?.osScript || null;
                        const databaseName = extractDatabaseName(resource);
                        const scriptName = scriptInfo?.fmScriptName || null;
                        const backupTarget = backupInfo?.backupTarget || null;

                        const nextRun = schedule.nextRun || null;
                        const lastRun = schedule.lastRun || null;
                        const status = schedule.status || 'IDLE';
                        const enabled = schedule.enabled !== false;
                        const lastError = schedule.lastError || 0;
                        const hasError = lastError !== 0;

                        // Build details string
                        const getDetails = () => {
                          if (scheduleType === 'FileMaker Script' && scriptName) {
                            return `${databaseName !== 'N/A' ? databaseName + ' / ' : ''}${scriptName}`;
                          }
                          if (scheduleType === 'Backup') {
                            return `${databaseName !== 'N/A' ? databaseName : 'N/A'}${backupTarget ? ` → ${backupTarget.split('/').pop()}` : ''}`;
                          }
                          if (scheduleType === 'System Script' && resource) {
                            return resource.split('/').pop() || resource;
                          }
                          return databaseName !== 'N/A' ? databaseName : 'N/A';
                        };
                        const details = getDetails();
                        
                        return (
                          <tr key={schedule.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">
                              <div className="flex flex-col">
                                <span>{schedule.name || 'Unnamed'}</span>
                                {scriptName && (
                                  <span className="text-xs text-gray-400 dark:text-gray-500 mt-1">Script: {scriptName}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                {scheduleType}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                              <div className="flex flex-col gap-1">
                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full w-fit ${
                                  enabled
                                    ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                                }`}>
                                  {enabled ? 'Enabled' : 'Disabled'}
                                </span>
                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full w-fit ${
                                  status === 'RUNNING'
                                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                                    : status === 'IDLE'
                                    ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                                    : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                                }`}>
                                  {status}
                                </span>
                                {hasError && (
                                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full w-fit bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300">
                                    Error: {lastError}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                              {nextRun ? (
                                <div className="flex flex-col">
                                  <span>{formatDate(nextRun)}</span>
                                </div>
                              ) : 'N/A'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                              {lastRun ? (
                                <div className="flex flex-col">
                                  <span>{formatDate(lastRun)}</span>
                                  {!hasError && lastError === 0 && (
                                    <span className="text-xs text-green-600 dark:text-green-400 mt-1">✓ Success</span>
                                  )}
                                </div>
                              ) : 'Never'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                              <span className="text-xs">{frequency}</span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                              <div className="flex flex-col">
                                <span className="break-all">{details}</span>
                                {schedule.filemakerScriptType?.fmScriptParam && (
                                  <span className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                    Param: {schedule.filemakerScriptType.fmScriptParam}
                                  </span>
                                )}
                                {schedule.backupType?.maxBackups && (
                                  <span className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                    Max: {schedule.backupType.maxBackups} backups
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500 dark:text-gray-400">No schedules configured</p>
              )}
            </section>

            {/* Active Clients */}
            <section>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <Users className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                Active Clients ({data.clients.length})
              </h3>
              {data.clients.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Name</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">App Type</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">IP Address</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {data.clients.map((client) => (
                        <tr key={client.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">{client.name}</td>
                          <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{(client as any).appType || 'N/A'}</td>
                          <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{client.address || 'N/A'}</td>
                          <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              client.status === 'NORMAL' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                            }`}>
                              {client.status || 'Unknown'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500 dark:text-gray-400">No active clients</p>
              )}
            </section>

            {/* Backup Configuration */}
            <section>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <Cloud className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                Backup Configuration
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Progressive Backup</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{data.backup.progressiveBackup ? 'Enabled' : 'Disabled'}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Parallel Backup</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{data.backup.parallelBackup ? 'Enabled' : 'Disabled'}</p>
                </div>
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </Layout>
  );
}
