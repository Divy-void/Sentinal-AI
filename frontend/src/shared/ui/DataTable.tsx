import type { ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  caption?: string;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  caption,
}: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-900/40">
      <table className="min-w-full divide-y divide-slate-800/80 text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-slate-900/90 text-xs uppercase tracking-wider text-slate-400">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`px-4 py-3 font-medium ${col.align === 'right' ? 'text-right' : 'text-left'}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className={
                onRowClick
                  ? 'cursor-pointer transition-colors hover:bg-slate-800/50'
                  : 'hover:bg-slate-900/40'
              }
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`whitespace-nowrap px-4 py-3 text-slate-200 ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {onRowClick && col.key === columns[0]?.key ? (
                    <button
                      type="button"
                      onClick={() => onRowClick(row)}
                      onKeyDown={(event) => {
                        if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
                          event.preventDefault();
                          onRowClick(row);
                        }
                      }}
                      aria-label={`Open details for ${rowKey(row)}`}
                      className="w-full rounded text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
                    >
                      {col.render(row)}
                    </button>
                  ) : col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
