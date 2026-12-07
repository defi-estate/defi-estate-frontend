import clsx from 'clsx';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Placeholder for a list or section with nothing to show yet. */
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={clsx(
        'border-border flex flex-col items-center justify-center gap-2 rounded-card border border-dashed px-6 py-14 text-center',
        className,
      )}
    >
      {Icon && <Icon className="text-muted mb-1 h-8 w-8" aria-hidden />}
      <p className="text-base font-medium">{title}</p>
      {description && <p className="text-muted max-w-md text-sm">{description}</p>}
      {action && <div className="pt-3">{action}</div>}
    </div>
  );
}
