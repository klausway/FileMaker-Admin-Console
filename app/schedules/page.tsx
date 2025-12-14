'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { apiClient } from '@/lib/api-client';
import { getErrorMessage, formatDate, formatDateOnly } from '@/lib/utils';
import {
  getScheduleType,
  getFrequencyDescription,
  extractDatabaseName,
  getScriptInfo,
  getBackupInfo,
  getSystemScriptInfo,
  getScheduleTiming,
} from '@/lib/schedule-utils';
import { useDataFetching } from '@/hooks/useDataFetching';
import LoadingSpinner from '@/components/LoadingSpinner';
import ErrorMessage from '@/components/ErrorMessage';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Calendar, Plus, RefreshCw, Edit, Trash2, Copy, CheckCircle, XCircle, ChevronDown, ChevronUp, Play, Database, Clock, FileText, HardDrive } from 'lucide-react';

export default function SchedulesPage() {
  const [expandedSchedule, setExpandedSchedule] = useState<string | null>(null);

  const { data: schedules, loading, error, refetch: fetchSchedules } = useDataFetching({
    fetchFn: async () => {
      const response = await apiClient.listSchedules();
      return Array.isArray(response.response) ? response.response : [];
    },
  });

  const handleDuplicate = async (scheduleId: string) => {
    try {
      await apiClient.duplicateSchedule(Number(scheduleId));
      await fetchSchedules();
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    }
  };

  const handleDelete = async (scheduleId: string) => {
    if (!confirm('Are you sure you want to delete this schedule?')) {
      return;
    }
    try {
      await apiClient.deleteSchedule(Number(scheduleId));
      await fetchSchedules();
    } catch (err: any) {
      alert(getErrorMessage(err.response?.data?.messages || []));
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          title="Schedules"
          description="Manage automated schedules"
          actions={
            <>
              <button
                onClick={fetchSchedules}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 dark:bg-primary-500 text-white rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button className="flex items-center gap-2 px-4 py-2 bg-green-600 dark:bg-green-700 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 transition-colors">
                <Plus className="h-5 w-5" />
                <span>New Schedule</span>
              </button>
            </>
          }
        />

        <ErrorMessage message={error || ''} />

        {loading ? (
          <LoadingSpinner size="md" className="py-12" />
        ) : !schedules || schedules.length === 0 ? (
          <EmptyState icon={Calendar} message="No schedules found" />
        ) : (
          <div className="space-y-4">
            {schedules.map((schedule: any) => {
              const isExpanded = expandedSchedule === schedule.id;
              const scheduleType = getScheduleType(schedule);
              const enabled = schedule.enabled !== false;
              const status = schedule.status || 'IDLE';
              const lastRun = schedule.lastRun || null;
              const nextRun = schedule.nextRun || null;
              const lastError = schedule.lastError || 0;
              const hasError = lastError !== 0;

              // Extract information using utility functions
              const scriptInfo = getScriptInfo(schedule);
              const backupInfo = getBackupInfo(schedule);
              const systemScriptInfo = getSystemScriptInfo(schedule);
              const timing = getScheduleTiming(schedule);
              
              const databaseName = scriptInfo?.databaseName || backupInfo?.databaseName || 'N/A';
              const scriptName = scriptInfo?.scriptName || null;

              return (
                <div key={schedule.id} className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 overflow-hidden">
                  {/* Main Row */}
                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <Calendar className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{schedule.name || 'Unnamed'}</h3>
                              {status === 'RUNNING' && (
                                <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                                  <Play className="h-3 w-3" />
                                  RUNNING
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-500 dark:text-gray-400">
                              <span>Type: <span className="font-medium text-gray-700 dark:text-gray-300">{scheduleType}</span></span>
                              {databaseName !== 'N/A' && (
                                <span className="flex items-center gap-1">
                                  <Database className="h-3 w-3" />
                                  <span className="font-medium text-gray-700 dark:text-gray-300">{databaseName}</span>
                                </span>
                              )}
                              {scriptName && (
                                <span className="flex items-center gap-1">
                                  <FileText className="h-3 w-3" />
                                  <span className="font-medium text-gray-700 dark:text-gray-300">{scriptName}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {/* Last Run & Error Info */}
                        <div className="text-right">
                          <div className="text-sm text-gray-500 dark:text-gray-400">Last Run</div>
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {lastRun ? formatDate(lastRun) : 'Never'}
                          </div>
                          {hasError ? (
                            <div className="flex items-center justify-end gap-1 mt-1">
                              <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                              <span className="text-xs text-red-600 dark:text-red-400">Error: {lastError}</span>
                            </div>
                          ) : lastRun && lastError === 0 ? (
                            <div className="flex items-center justify-end gap-1 mt-1">
                              <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                              <span className="text-xs text-green-600 dark:text-green-400">Success</span>
                            </div>
                          ) : null}
                        </div>
                        
                        {/* Next Run */}
                        {nextRun && (
                          <div className="text-right">
                            <div className="text-sm text-gray-500 dark:text-gray-400">Next Run</div>
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {formatDate(nextRun)}
                            </div>
                          </div>
                        )}

                        {/* Status Badge */}
                        <StatusBadge status={status} enabled={enabled} />

                        {/* Expand/Collapse Button */}
                        <button
                          onClick={() => setExpandedSchedule(isExpanded ? null : schedule.id)}
                          className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                          title={isExpanded ? 'Collapse' : 'Expand details'}
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-5 w-5" />
                          ) : (
                            <ChevronDown className="h-5 w-5" />
                          )}
                        </button>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDuplicate(schedule.id)}
                            className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                            title="Duplicate"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(schedule.id)}
                            className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {/* Schedule Configuration */}
                        <div className="space-y-3">
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            Schedule Timing
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Frequency:</span>
                              <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{timing.frequency}</span>
                            </div>
                            {timing.startTimeStamp && (
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Start Time:</span>
                                <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{formatDate(timing.startTimeStamp)}</span>
                              </div>
                            )}
                            {nextRun && (
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Next Run:</span>
                                <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{formatDate(nextRun)}</span>
                              </div>
                            )}
                            {timing.daysOfWeek && (
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Days of Week:</span>
                                <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{timing.daysOfWeek.join(', ')}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Script/Backup Details */}
                        <div className="space-y-3">
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                            {scheduleType === 'FileMaker Script' ? (
                              <FileText className="h-4 w-4" />
                            ) : scheduleType === 'Backup' ? (
                              <HardDrive className="h-4 w-4" />
                            ) : (
                              <Database className="h-4 w-4" />
                            )}
                            {scheduleType} Details
                          </h4>
                          <div className="space-y-2 text-sm">
                            {scheduleType === 'FileMaker Script' && scriptInfo && (
                              <>
                                {scriptInfo.databaseName !== 'N/A' && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Database:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{scriptInfo.databaseName}</span>
                                  </div>
                                )}
                                {scriptInfo.scriptName && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Script:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{scriptInfo.scriptName}</span>
                                  </div>
                                )}
                                {scriptInfo.scriptAccount && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Account:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{scriptInfo.scriptAccount}</span>
                                  </div>
                                )}
                                {scriptInfo.scriptParam && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Parameter:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{scriptInfo.scriptParam}</span>
                                  </div>
                                )}
                                {scriptInfo.timeout !== null && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Timeout:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">
                                      {scriptInfo.timeout} {scriptInfo.timeout === 0 ? 'minutes (unlimited)' : 'minutes'}
                                    </span>
                                  </div>
                                )}
                                <div>
                                  <span className="text-gray-500 dark:text-gray-400">Auto Abort:</span>
                                  <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{scriptInfo.autoAbort ? 'Yes' : 'No'}</span>
                                </div>
                              </>
                            )}
                            {scheduleType === 'Backup' && backupInfo && (
                              <>
                                {backupInfo.backupTarget && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Backup Target:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100 break-all">{backupInfo.backupTarget}</span>
                                  </div>
                                )}
                                {backupInfo.resource && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Source:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100 break-all">{backupInfo.resource}</span>
                                  </div>
                                )}
                                {backupInfo.maxBackups !== null && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Max Backups:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{backupInfo.maxBackups}</span>
                                  </div>
                                )}
                                <div>
                                  <span className="text-gray-500 dark:text-gray-400">Verify:</span>
                                  <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{backupInfo.verify ? 'Yes' : 'No'}</span>
                                </div>
                                <div>
                                  <span className="text-gray-500 dark:text-gray-400">Clone:</span>
                                  <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{backupInfo.clone ? 'Yes' : 'No'}</span>
                                </div>
                                {backupInfo.cloneOnly && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Clone Only:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">Yes</span>
                                  </div>
                                )}
                              </>
                            )}
                            {scheduleType === 'System Script' && systemScriptInfo && (
                              <>
                                <div>
                                  <span className="text-gray-500 dark:text-gray-400">Script Path:</span>
                                  <span className="ml-2 font-medium text-gray-900 dark:text-gray-100 break-all">{systemScriptInfo.scriptPath || 'N/A'}</span>
                                </div>
                                {systemScriptInfo.scriptParam && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Parameters:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{systemScriptInfo.scriptParam}</span>
                                  </div>
                                )}
                                {systemScriptInfo.timeout !== null && (
                                  <div>
                                    <span className="text-gray-500 dark:text-gray-400">Timeout:</span>
                                    <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{systemScriptInfo.timeout} minutes</span>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        {/* Run History & Status */}
                        <div className="space-y-3">
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Run History</h4>
                          <div className="space-y-2 text-sm">
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Status:</span>
                              <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                status === 'RUNNING'
                                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                                  : status === 'IDLE'
                                  ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                                  : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                              }`}>
                                {status}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Last Run:</span>
                              <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">
                                {lastRun ? formatDate(lastRun) : 'Never'}
                              </span>
                            </div>
                            {hasError ? (
                              <div className="flex items-center gap-2">
                                <span className="text-gray-500 dark:text-gray-400">Last Error:</span>
                                <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300">
                                  <XCircle className="h-3 w-3" />
                                  Error Code: {lastError}
                                </span>
                              </div>
                            ) : lastRun && (
                              <div className="flex items-center gap-2">
                                <span className="text-gray-500 dark:text-gray-400">Last Result:</span>
                                <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                                  <CheckCircle className="h-3 w-3" />
                                  Success
                                </span>
                              </div>
                            )}
                            {nextRun && (
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Next Scheduled:</span>
                                <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{formatDate(nextRun)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
