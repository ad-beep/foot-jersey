import { cn } from '@/lib/utils';

// One per card at most. Sits in the data line, never on the photo. No fills.
type BadgeVariant = 'neutral' | 'error';

const variantStyles: Record<BadgeVariant, string> = {
  neutral: 'border-border-strong text-text',
  error: 'border-error text-error',
};

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn('t-micro inline-flex items-center border px-1.5', variantStyles[variant], className)}
      {...props}
    />
  );
}
