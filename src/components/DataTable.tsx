import { useState } from 'react';
import { flexRender, type RowData } from '@tanstack/react-table';
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type LegacyColumnDef,
  useLegacyTable,
} from '@tanstack/react-table/legacy';
import { CaretDown, CaretLeft, CaretRight, CaretUp } from '@phosphor-icons/react';

export type ErpColumnDef<TData extends RowData> = LegacyColumnDef<TData, unknown>;

interface DataTableProps<TData extends RowData> {
  data: TData[];
  columns: ErpColumnDef<TData>[];
  pageSize?: number;
  emptyMessage?: string;
  onRowClick?: (row: TData) => void;
  getRowClassName?: (row: TData) => string;
}

export function DataTable<TData extends RowData>({
  data,
  columns,
  pageSize = 25,
  emptyMessage = 'No matching records found.',
  onRowClick,
  getRowClassName,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });

  const table = useLegacyTable<TData>({
    data,
    columns,
    state: {
      sorting,
      pagination,
    },
    onSortingChange: (updater) => {
      setSorting((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    },
    onPaginationChange: (updater) => {
      setPagination((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const rows = table.getRowModel().rows;
  const pageCount = Math.max(1, table.getPageCount());

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[12px]">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-[var(--border-subtle)] text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]"
              >
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      className={`py-2.5 px-2 font-semibold select-none ${
                        canSort ? 'cursor-pointer hover:text-[var(--text-primary)]' : ''
                      }`}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                    >
                      <span className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sorted === 'asc' && <CaretUp size={11} weight="bold" />}
                        {sorted === 'desc' && <CaretDown size={11} weight="bold" />}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-8 text-center text-[12px] text-[var(--text-muted)]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const extraCls = getRowClassName ? getRowClassName(row.original) : '';
                return (
                  <tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={`transition-colors ${
                      onRowClick ? 'cursor-pointer hover:bg-[var(--bg-surface-subtle)]' : ''
                    } ${extraCls}`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="py-2.5 px-2">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {data.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
          <span>
            Showing {rows.length} of {data.length} records · Page {pagination.pageIndex + 1} of{' '}
            {pageCount}
          </span>
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Rows per page"
              value={pagination.pageSize}
              onChange={(e) =>
                setPagination({ pageIndex: 0, pageSize: Number(e.target.value) || 25 })
              }
              className="px-2 py-1 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
              aria-label="Previous page"
              className="w-7 h-7 rounded-full border border-[var(--border-subtle)] flex items-center justify-center disabled:opacity-40 cursor-pointer hover:bg-[var(--bg-surface-subtle)]"
            >
              <CaretLeft size={13} />
            </button>
            <button
              type="button"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
              aria-label="Next page"
              className="w-7 h-7 rounded-full border border-[var(--border-subtle)] flex items-center justify-center disabled:opacity-40 cursor-pointer hover:bg-[var(--bg-surface-subtle)]"
            >
              <CaretRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
