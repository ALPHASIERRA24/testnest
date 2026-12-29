import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-sm font-bold transition-colors disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-leaf text-white hover:bg-ink',
        lotus: 'bg-lotus text-ink hover:bg-lotus/80',
        outline: 'border border-border bg-white text-ink hover:bg-petal',
        ghost: 'text-ink hover:bg-lotus/30',
      },
      size: {
        default: 'min-h-[44px] px-5 py-2.5 text-base',
        sm: 'min-h-[44px] px-3.5 py-2 text-sm',
        lg: 'min-h-[48px] px-6 py-3 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size, className }))} {...props} />
  ),
);
Button.displayName = 'Button';
