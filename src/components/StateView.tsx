import type { ReactNode } from 'react';

export function StateView({
  loading,
  error,
  empty,
  children,
}: {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  children: ReactNode;
}) {
  if (loading) {
    return <div className="py-8 text-center text-gray-500">Loading…</div>;
  }
  if (error) {
    return <div className="py-8 text-center text-red-600">{error}</div>;
  }
  if (empty) {
    return <div className="py-8 text-center text-gray-500">No data</div>;
  }
  return <>{children}</>;
}
