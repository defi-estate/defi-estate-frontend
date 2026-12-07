import clsx from 'clsx';
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

const VARIANTS: Record<AlertVariant, { className: string; icon: LucideIcon; iconClass: string }> =
  {
    info: { className: 'border-border bg-surface-raised', icon: Info, iconClass: 'text-muted' },
    success: {
      className: 'border-primary/40 bg-primary/10',
      icon: CircleCheck,
      iconClass: 'text-primary',
    },
    warning: {
      className: 'border-accent/40 bg-accent/10',
      icon: TriangleAlert,
      iconClass: 'text-accent',
    },
    error: {
      className: 'border-danger/40 bg-danger/10',
      icon: CircleAlert,
      iconClass: 'text-danger',
    },
  };

interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  variant?: AlertVariant;
  title?: ReactNode;
  /** Optional trailing action, such as a retry button. */
  action?: ReactNode;
}

/**
 * Inline message for a section of the page. Errors use role="alert" so they
 * are announced immediately; other variants use role="status".
 */
export function Alert({
  variant = 'info',
  title,
  action,
  className,
  children,
  ...props
}: AlertProps) {
  const { className: variantClass, icon: Icon, iconClass } = VARIANTS[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={clsx(
        'text-text flex items-start gap-3 rounded-lg border p-4 text-sm',
        variantClass,
        className,
      )}
      {...props}
    >
      <Icon className={clsx('mt-0.5 h-4 w-4 shrink-0', iconClass)} aria-hidden />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="break-words">{children}</div>}
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}
