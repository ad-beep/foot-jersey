'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'link' | 'quiet' | 'icon';
type Size = 'sm' | 'md' | 'lg';

// Hover underlines the label; disabled is a flat grey fill, not opacity.
const variantStyles: Record<Variant, string> = {
  primary: 'bg-inverse text-on-inverse hover:underline underline-offset-4',
  secondary: 'bg-bg border border-border-strong text-text hover:bg-surface',
  link: 'bg-transparent text-link underline underline-offset-4 hover:no-underline px-0',
  quiet: 'bg-transparent text-text hover:bg-surface',
  icon: 'bg-transparent text-text hover:bg-surface',
};

const sizeStyles: Record<Size, string> = {
  sm: 'h-11 px-4',
  md: 'h-12 px-6',
  lg: 'h-14 px-6',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, asChild = false, children, ...props }, ref) => {
    const isDisabled = disabled || loading;
    const Comp = asChild ? Slot : 'button';

    return (
      <Comp
        ref={ref}
        className={cn(
          't-label inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors duration-150',
          variantStyles[variant],
          variant === 'icon' ? 'w-11 h-11' : variant === 'link' ? 'h-11' : sizeStyles[size],
          isDisabled && variant !== 'link' && 'bg-border text-text-muted border-transparent hover:no-underline cursor-not-allowed',
          className,
        )}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <span
            className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"
            role="status"
            aria-label="Loading"
          />
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = 'Button';

export { Button };
