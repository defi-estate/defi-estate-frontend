import type { ComponentProps } from 'react';
import { Link } from '@/i18n/routing';
import { buttonClasses, type ButtonStyleOptions } from './Button';

type ButtonLinkProps = ComponentProps<typeof Link> & Omit<ButtonStyleOptions, 'className'>;

/** A locale-aware link styled as a button. */
export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses({ variant, size, className })} {...props} />;
}
