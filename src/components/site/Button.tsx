import type { ComponentProps, ReactNode } from 'react';
import { Link } from '@/lib/i18n/navigation';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary';
export type ButtonSize = 'md' | 'lg';

interface ButtonStyleProps {
  /** primary: teal on forest / forest on cream (resolved by data-surface). secondary: glass. tertiary: text. */
  variant?: ButtonVariant;
  /** lg = 52px, md = 44px. */
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

type LinkButtonProps = ButtonStyleProps &
  Omit<ComponentProps<typeof Link>, 'className' | 'children'>;

type NativeButtonProps = ButtonStyleProps &
  Omit<ComponentProps<'button'>, 'className' | 'children'> & { href?: undefined };

export type ButtonProps = LinkButtonProps | NativeButtonProps;

const base =
  'group relative inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-pill font-bold ' +
  'transition-[scale,filter,background-color,box-shadow] duration-(--duration-spring-ui) ease-(--ease-spring-ui) ' +
  'active:scale-97 disabled:pointer-events-none disabled:opacity-50';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-(--btn-primary-bg) text-(--btn-primary-fg) ' +
    'shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_10px_28px_-14px_var(--btn-primary-shadow)] ' +
    'hover:brightness-[1.06]',
  secondary:
    'border border-[rgb(255_255_255/0.16)] bg-[rgb(255_255_255/0.06)] text-fg-strong backdrop-blur-[24px] backdrop-saturate-[1.7] ' +
    'shadow-[inset_0_1px_0_rgb(255_255_255/0.16)] hover:bg-[rgb(255_255_255/0.1)] ' +
    'in-data-[surface=cream]:border-[color-mix(in_oklab,var(--color-forest)_14%,transparent)] in-data-[surface=cream]:bg-[rgb(255_255_255/0.55)] in-data-[surface=cream]:shadow-[inset_0_1px_0_rgb(255_255_255/0.9)]',
  tertiary: 'text-fg-strong',
};

const sizes: Record<ButtonVariant, Record<ButtonSize, string>> = {
  primary: { lg: 'h-13 px-7 text-[1.0625rem]', md: 'h-11 px-5 text-ui' },
  secondary: { lg: 'h-13 px-7 text-[1.0625rem]', md: 'h-11 px-5 text-ui' },
  tertiary: { lg: 'h-13 text-[1.0625rem]', md: 'h-11 text-ui' },
};

function Label({ variant, children }: { variant: ButtonVariant; children: ReactNode }) {
  if (variant !== 'tertiary') return <span className="relative">{children}</span>;
  // Tertiary: a resting hairline plus an underline that grows from the left on hover/focus.
  return (
    <span className="relative before:absolute before:inset-x-0 before:-bottom-1 before:h-px before:bg-current before:opacity-30 link-underline">
      {children}
    </span>
  );
}

/** Pill button. Renders a localized <Link> when `href` is given, otherwise a <button>. */
export function Button({ variant = 'primary', size = 'lg', className, children, ...rest }: ButtonProps) {
  const classes = cn(base, variants[variant], sizes[variant][size], className);
  const label = <Label variant={variant}>{children}</Label>;

  if (rest.href !== undefined) {
    const linkProps = rest as Omit<LinkButtonProps, keyof ButtonStyleProps>;
    return (
      <Link {...linkProps} className={classes}>
        {label}
      </Link>
    );
  }

  const buttonProps = rest as Omit<NativeButtonProps, keyof ButtonStyleProps | 'href'>;
  return (
    <button type="button" {...buttonProps} className={classes}>
      {label}
    </button>
  );
}
