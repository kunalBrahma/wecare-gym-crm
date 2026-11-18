"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { ChevronRightIcon } from "lucide-react"

import { EmployeeStatusBadge } from "@/components/employees/employee-status-badge"
import { DataTable } from "@/components/shared/data-table"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { Button } from "@/components/ui/button"
import type { EmployeeStatus } from "@/generated/prisma/enums"
import { formatDate, formatINR } from "@/lib/format"

export type EmployeeRow = {
  id: string
  employeeCode: string
  name: string
  phone: string
  photoUrl: string | null
  designation: string
  salary: number
  status: EmployeeStatus
  joinedAt: string
}

export function EmployeesTable({
  employees,
  total,
  page,
  pageSize,
}: {
  employees: EmployeeRow[]
  total: number
  page: number
  pageSize: number
}) {
  const columns: ColumnDef<EmployeeRow>[] = [
    { header: "Code", cell: ({ row }) => <span className="font-mono text-sm">{row.original.employeeCode}</span> },
    {
      header: "Employee",
      cell: ({ row }) => (
        <div className="flex min-w-0 items-center gap-3">
          <PersonAvatar name={row.original.name} photoUrl={row.original.photoUrl} />
          <div className="min-w-0">
            <Link href={`/employees/${row.original.id}`} className="font-medium hover:underline">
              {row.original.name}
            </Link>
            <p className="text-muted-foreground" data-numeric>
              {row.original.phone}
            </p>
          </div>
        </div>
      ),
    },
    { header: "Designation", cell: ({ row }) => row.original.designation },
    { header: "Status", cell: ({ row }) => <EmployeeStatusBadge status={row.original.status} /> },
    { header: "Salary / month", cell: ({ row }) => formatINR(row.original.salary) },
    { header: "Joined", cell: ({ row }) => formatDate(row.original.joinedAt) },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="text-right">
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/employees/${row.original.id}`}>View</Link>
          </Button>
        </div>
      ),
    },
  ]

  return (
    <DataTable
      columns={columns}
      data={employees}
      total={total}
      page={page}
      pageSize={pageSize}
      getRowId={(e) => e.id}
      renderCard={(e) => (
        <Link
          href={`/employees/${e.id}`}
          className="flex items-center gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/50"
        >
          <PersonAvatar name={e.name} photoUrl={e.photoUrl} size="md" className="self-start" />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{e.name}</p>
                <p className="text-sm text-muted-foreground">{e.designation}</p>
              </div>
              <EmployeeStatusBadge status={e.status} />
            </div>
            <p className="text-sm text-muted-foreground" data-numeric>
              <span className="font-mono">{e.employeeCode}</span> · {e.phone} · {formatINR(e.salary)}/mo
            </p>
          </div>
          <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}
    />
  )
}
