import { Loader2, Inbox, AlertCircle } from 'lucide-react';
import Button from './Button';

export const Spinner = ({ className = 'h-5 w-5' }) => (
  <Loader2 className={`animate-spin text-primary ${className}`} aria-label="Loading" />
);

export const PageLoader = ({ label = 'Loading…' }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-slate-500" role="status">
    <Spinner />
    <span className="text-sm">{label}</span>
  </div>
);

export const EmptyState = ({ title, message, action }) => (
  <div className="flex flex-col items-center px-4 py-14 text-center">
    <Inbox className="mb-3 h-10 w-10 text-slate-300" aria-hidden="true" />
    <h3 className="font-semibold">{title}</h3>
    {message && <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorBanner = ({ message, onRetry }) => (
  <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
    <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
    <p className="flex-1">{message}</p>
    {onRetry && (
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    )}
  </div>
);
