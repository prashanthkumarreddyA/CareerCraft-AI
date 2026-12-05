import { AlertCircle } from 'lucide-react';
import Card from './Card';

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div role="status" className="mx-auto w-full max-w-2xl space-y-4">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="h-8 w-2/5 rounded-control bg-divider motion-safe:animate-pulse" />
      <div aria-hidden="true" className="h-32 rounded-panel bg-divider motion-safe:animate-pulse" />
    </div>
  );
}

export function EmptyState({ title, children, action, heading: Heading = 'h2' }) {
  return (
    <Card className="space-y-3 text-center">
      <Heading className="text-section font-semibold text-ink">{title}</Heading>
      {children && <p className="text-sm text-secondary">{children}</p>}
      {action}
    </Card>
  );
}

export function ErrorState({ children, action }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint p-3 text-sm text-danger">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 space-y-2 break-words">
        <div>{children}</div>
        {action}
      </div>
    </div>
  );
}
