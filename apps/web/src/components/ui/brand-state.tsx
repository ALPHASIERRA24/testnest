import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function BrandStatusState({
  message,
  loading = false,
  className,
  children,
}: {
  message: string;
  loading?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn('flex flex-col items-center justify-center gap-3 py-10 text-center', className)}
    >
      <img
        src="/brand/testnest-symbol.svg"
        alt=""
        aria-hidden="true"
        className={cn('h-12 w-12 object-contain', loading && 'animate-pulse')}
      />
      <p className="max-w-md text-sm font-medium text-ink">{message}</p>
      {children}
    </div>
  );
}

export function BrandErrorAlert({ message, className }: { message: string; className?: string }) {
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-control border border-danger bg-white px-4 py-3 text-sm font-medium text-danger',
        className,
      )}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function BrandSuccessAlert({ message, className }: { message: string; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink',
        className,
      )}
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
