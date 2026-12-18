import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="mt-2 text-xl font-semibold">This page doesn't exist</h1>
      <p className="mt-1 text-sm text-slate-500">The link may be wrong, or the page may have moved.</p>
      <Link to="/" className="mt-6 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
        Back to overview
      </Link>
    </div>
  );
}
