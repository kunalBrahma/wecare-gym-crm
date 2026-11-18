"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { ChevronRightIcon } from "lucide-react"

import { DataTable } from "@/components/shared/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatDateTime } from "@/lib/format"

export type UserRow = {
  id: string
  name: string
  email: string
  role: "ADMIN" | "SUB_ADMIN"
  isActive: boolean
  permissions: string[]
  lastLoginAt: string | null
}

function RoleBadge({ role }: { role: UserRow["role"] }) {
  return <Badge variant={role === "ADMIN" ? "default" : "secondary"}>{role === "ADMIN" ? "Admin" : "Sub admin"}</Badge>
}

function StatusBadge({ active }: { active: boolean }) {
  return <Badge variant={active ? "outline" : "destructive"}>{active ? "Active" : "Inactive"}</Badge>
}

function accessSummary(user: UserRow): string {
  if (user.role === "ADMIN") return "Full access"
  const count = user.permissions.length
  return count === 0 ? "No access" : `${count} permission${count === 1 ? "" : "s"}`
}

export function UsersTable({
  users,
  currentUserId,
  total,
  page,
  pageSize,
}: {
  users: UserRow[]
  currentUserId: string
  total: number
  page: number
  pageSize: number
}) {
  const columns: ColumnDef<UserRow>[] = [
    {
      header: "Name",
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="truncate font-medium">
            {row.original.name}
            {row.original.id === currentUserId && <span className="ml-2 text-muted-foreground">(you)</span>}
          </p>
          <p className="truncate text-muted-foreground">{row.original.email}</p>
        </div>
      ),
    },
    { header: "Role", cell: ({ row }) => <RoleBadge role={row.original.role} /> },
    { header: "Access", cell: ({ row }) => accessSummary(row.original) },
    { header: "Status", cell: ({ row }) => <StatusBadge active={row.original.isActive} /> },
    {
      header: "Last sign-in",
      cell: ({ row }) =>
        row.original.lastLoginAt ? (
          formatDateTime(row.original.lastLoginAt)
        ) : (
          <span className="text-muted-foreground">Never</span>
        ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="text-right">
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/admin/${row.original.id}`}>Manage</Link>
          </Button>
        </div>
      ),
    },
  ]

  return (
    <DataTable
      columns={columns}
      data={users}
      total={total}
      page={page}
      pageSize={pageSize}
      getRowId={(u) => u.id}
      renderCard={(u) => (
        <Link
          href={`/admin/${u.id}`}
          className="flex items-center gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/50"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <div className="min-w-0">
              <p className="truncate font-medium">
                {u.name}
                {u.id === currentUserId && <span className="ml-2 text-muted-foreground">(you)</span>}
              </p>
              <p className="truncate text-sm text-muted-foreground">{u.email}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <RoleBadge role={u.role} />
              <StatusBadge active={u.isActive} />
              <span className="text-muted-foreground">{accessSummary(u)}</span>
            </div>
          </div>
          <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}
    />
  )
}
