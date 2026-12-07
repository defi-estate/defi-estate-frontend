import clsx from 'clsx';
import type { HTMLAttributes } from 'react';

export type BadgeVariant = 'neutral' | 'primary' | 'warning' | 'danger';

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-raised text-muted',
  primary: 'bg-primary/15 text-primary',
  warning: 'bg-accent/15 text-accent',
  danger: 'bg-danger/15 text-danger',
};

export function Badge({
  variant = 'neutral',
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={clsx(
        'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
