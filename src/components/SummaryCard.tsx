import { Link } from 'react-router-dom';

export function SummaryCard({
  label,
  value,
  to,
}: {
  label: string;
  value: string | number;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="block rounded-[var(--radius-panel)] bg-white p-6 shadow-sm hover:shadow"
    >
      <div className="text-sm text-gray-500">{label}</div>
      <div className="mt-2 text-3xl font-semibold">{value}</div>
    </Link>
  );
}
