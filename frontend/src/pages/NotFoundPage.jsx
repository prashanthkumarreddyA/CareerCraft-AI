import { Link } from 'react-router';
import { EmptyState } from '../components/PageState';

export default function NotFoundPage() {
  return (
    <div className="mx-auto mt-8 max-w-md">
      <EmptyState
        heading="h1"
        title="Page not found"
        action={<Link to="/" className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-primary hover:bg-brand-50 lg:min-h-10">Back to dashboard</Link>}
      >
        The page you are looking for does not exist.
      </EmptyState>
    </div>
  );
}
