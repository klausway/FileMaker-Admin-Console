import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  message: string;
  className?: string;
}

export default function EmptyState({ icon: Icon, message, className = '' }: EmptyStateProps) {
  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center border border-gray-200 dark:border-gray-700 ${className}`}
    >
      <Icon className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
      <p className="text-gray-600 dark:text-gray-400">{message}</p>
    </div>
  );
}
