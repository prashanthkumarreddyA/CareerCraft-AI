import { Loader2 } from 'lucide-react';

const variants = {
  primary: 'border-transparent bg-primary text-white hover:bg-primary-hover',
  secondary: 'border-control bg-surface text-ink hover:bg-canvas',
  ghost: 'border-transparent text-ink hover:bg-brand-50',
  destructive: 'border-transparent bg-danger text-white hover:bg-red-900',
};

export default function Button({ variant = 'primary', type = 'button', pending, disabled, className = '', children, ...props }) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-control border px-3 text-sm font-semibold disabled:opacity-60 lg:min-h-10 lg:min-w-10 ${variants[variant]} ${className}`}
    >
      {pending && <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
      {children}
    </button>
  );
}
