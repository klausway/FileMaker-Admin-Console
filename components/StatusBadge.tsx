interface StatusBadgeProps {
  status: string;
  enabled?: boolean;
  className?: string;
}

export default function StatusBadge({ status, enabled, className = '' }: StatusBadgeProps) {
  const getStatusClasses = () => {
    if (status === 'RUNNING') {
      return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300';
    }
    if (status === 'IDLE' || status === 'NORMAL' || status === 'running') {
      return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
    }
    if (status === 'CLOSED' || status === 'stopped') {
      return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
    }
    return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300';
  };

  const getEnabledClasses = () => {
    if (enabled === true) {
      return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
    }
    if (enabled === false) {
      return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300';
    }
    return '';
  };

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {status && (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full w-fit ${getStatusClasses()}`}>
          {status}
        </span>
      )}
      {enabled !== undefined && (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full w-fit ${getEnabledClasses()}`}>
          {enabled ? 'Enabled' : 'Disabled'}
        </span>
      )}
    </div>
  );
}
