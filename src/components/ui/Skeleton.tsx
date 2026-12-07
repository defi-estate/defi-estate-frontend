import type { HTMLAttributes } from 'react';

type SkeletonSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

const sizeClasses: Record<SkeletonSize, string> = {
  sm: 'h-4 w-24',
  md: 'h-6 w-48',
  lg: 'h-8 w-64',
  xl: 'h-12 w-full',
  full: 'h-full w-full',
};

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Preset dimensions for the skeleton placeholder. Omit it when sizing with
   * `className`, otherwise the two sets of height/width utilities conflict.
   */
  size?: SkeletonSize;
}

/**
 * Skeleton placeholder used while content is loading.
 * Built only from design tokens: `bg-surface-raised`, `rounded-card`, `animate-pulse`.
 */
export function Skeleton({ size, className = '', ...props }: SkeletonProps) {
  const classes = [
    'animate-pulse motion-reduce:animate-none',
    'rounded-card',
    'bg-surface-raised',
    size ? sizeClasses[size] : undefined,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <div className={classes} aria-hidden="true" role="presentation" {...props} />;
}

export default Skeleton;
