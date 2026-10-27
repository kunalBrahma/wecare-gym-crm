"use client"

import type * as React from "react"
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table"

import { ListPagination } from "@/components/shared/list-pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

/**
 * Server-paginated table. Rows are already the current page; pagination
 * and filters live in the URL. Below `md` each row renders as a card.
 */
export function DataTable<TData>({
  columns,
  data,
  total,
  page,
  pageSize,
  renderCard,
  getRowId,
}: {
  columns: ColumnDef<TData>[]
  data: TData[]
  total: number
  page: number
  pageSize: number
  renderCard: (row: TData) => React.ReactNode
  getRowId?: (row: TData) => string
}) {
  // TanStack Table returns non-memoizable functions; the React Compiler is not enabled here.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    rowCount: total,
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:hidden">
        {table.getRowModel().rows.map((row) => (
          <div key={row.id}>{renderCard(row.original)}</div>
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-lg border md:block">
        <Table>
          <TableHeader className="bg-muted/50">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="h-10">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ListPagination page={page} pageSize={pageSize} total={total} />
    </div>
  )
}
