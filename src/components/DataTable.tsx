import type { ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
}

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  onRowClick,
}: {
  columns: Column<T>[];
  rows: T[];
  onRowClick?: (row: T) => void;
}) {
  return (
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="border-b bg-gray-50">
          {columns.map((c) => (
            <th key={c.key} className="px-4 py-2 text-sm font-medium text-gray-500">
              {c.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.id}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={`border-b ${onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''}`}
          >
            {columns.map((c) => (
              <td key={c.key} className="px-4 py-2">
                {c.render ? c.render(row) : (row as Record<string, unknown>)[c.key] as ReactNode}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
