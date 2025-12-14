/**
 * Utility functions for parsing and formatting schedule data
 */

export interface ScheduleTiming {
  frequency: string;
  startTimeStamp: string | null;
  daysOfWeek: string[] | null;
  repeatTask?: {
    repeatFrequency: number;
    repeatInterval: string;
    endTime: string;
  } | null;
}

export type ScheduleType = 'FileMaker Script' | 'Backup' | 'System Script' | 'Unknown';

/**
 * Determines the schedule type based on the schedule object structure
 */
export function getScheduleType(schedule: any): ScheduleType {
  if (schedule.filemakerScriptType) return 'FileMaker Script';
  if (schedule.backupType) return 'Backup';
  if (schedule.systemScriptType) return 'System Script';
  return 'Unknown';
}

/**
 * Extracts and formats frequency description from schedule timing data
 */
export function getFrequencyDescription(schedule: any): string {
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
}

/**
 * Extracts database name from resource field
 */
export function extractDatabaseName(resource: string | undefined): string {
  if (!resource) return 'N/A';
  if (resource.startsWith('file:')) {
    return resource.replace('file:', '');
  }
  return resource;
}

/**
 * Gets timing information from schedule
 */
export function getScheduleTiming(schedule: any): ScheduleTiming {
  const timingInfo = schedule.everyndaysType || schedule.weeklyType;
  return {
    frequency: getFrequencyDescription(schedule),
    startTimeStamp: timingInfo?.startTimeStamp || null,
    daysOfWeek: schedule.weeklyType?.daysOfTheWeek || null,
    repeatTask: timingInfo?.repeatTask || null,
  };
}

/**
 * Extracts script information from schedule
 */
export function getScriptInfo(schedule: any) {
  const scriptInfo = schedule.filemakerScriptType;
  if (!scriptInfo) return null;

  const resource = scriptInfo.resource;
  return {
    scriptName: scriptInfo.fmScriptName || null,
    scriptAccount: scriptInfo.fmScriptAccount || null,
    scriptParam: scriptInfo.fmScriptParam || null,
    timeout: scriptInfo.timeout !== null ? scriptInfo.timeout : null,
    autoAbort: scriptInfo.autoAbort || false,
    databaseName: extractDatabaseName(resource),
    resource,
  };
}

/**
 * Extracts backup information from schedule
 */
export function getBackupInfo(schedule: any) {
  const backupInfo = schedule.backupType;
  if (!backupInfo) return null;

  const resource = backupInfo.resource;
  return {
    backupTarget: backupInfo.backupTarget || null,
    databaseName: extractDatabaseName(resource),
    resource,
    maxBackups: backupInfo.maxBackups !== null ? backupInfo.maxBackups : null,
    verify: backupInfo.verify || false,
    clone: backupInfo.clone || false,
    cloneOnly: backupInfo.cloneOnly || false,
  };
}

/**
 * Extracts system script information from schedule
 */
export function getSystemScriptInfo(schedule: any) {
  const scriptInfo = schedule.systemScriptType;
  if (!scriptInfo) return null;

  return {
    scriptPath: scriptInfo.osScript || null,
    scriptParam: scriptInfo.osScriptParam || null,
    timeout: scriptInfo.timeout !== null ? scriptInfo.timeout : null,
  };
}
