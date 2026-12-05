import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { EmptyState } from './PageState';

export default function RouteErrorBoundary() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : 'An unexpected error occurred while showing this page.';
  if (import.meta.env.DEV) console.error(error);

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <EmptyState
        heading="h1"
        title="Something went wrong"
        action={<Link to="/" className="inline-flex min-h-11 items-center rounded-control bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-hover lg:min-h-10">Back to dashboard</Link>}
      >
        {message}
      </EmptyState>
    </div>
  );
}
