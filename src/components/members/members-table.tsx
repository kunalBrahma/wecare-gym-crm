"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { ChevronRightIcon } from "lucide-react"

import { MemberAvatar } from "@/components/members/member-avatar"
import { MemberStatusBadge } from "@/components/members/member-status-badge"
import { DataTable } from "@/components/shared/data-table"
import { Button } from "@/components/ui/button"
import type { MemberStatus } from "@/generated/prisma/enums"
import { formatDate, lastValidDay } from "@/lib/format"

export type MemberRow = {
  id: string
  memberCode: string
  name: string
  phone: string
  photoUrl: string | null
  status: MemberStatus
  joinedAt: string
  latest: { planName: string; endDate: string } | null
}

function PlanCell({ latest }: { latest: MemberRow["latest"] }) {
  if (!latest) return <span className="text-muted-foreground">No plan</span>
  const expired = new Date(latest.endDate) <= new Date()
  return (
    <div>
      <p>{latest.planName}</p>
      <p className="text-sm text-muted-foreground">
        {expired ? "Ended" : "Valid till"} {formatDate(lastValidDay(latest.endDate))}
      </p>
    </div>
  )
}

export function MembersTable({
  members,
  total,
  page,
  pageSize,
}: {
  members: MemberRow[]
  total: number
  page: number
  pageSize: number
}) {
  const columns: ColumnDef<MemberRow>[] = [
    {
      header: "Code",
      cell: ({ row }) => <span className="font-mono text-sm">{row.original.memberCode}</span>,
    },
    {
      header: "Member",
      cell: ({ row }) => (
        <div className="flex min-w-0 items-center gap-3">
          <MemberAvatar name={row.original.name} photoUrl={row.original.photoUrl} />
          <div className="min-w-0">
            <Link href={`/members/${row.original.id}`} className="font-medium hover:underline">
              {row.original.name}
            </Link>
            <p className="text-muted-foreground" data-numeric>
              {row.original.phone}
            </p>
          </div>
        </div>
      ),
    },
    { header: "Status", cell: ({ row }) => <MemberStatusBadge status={row.original.status} /> },
    { header: "Plan", cell: ({ row }) => <PlanCell latest={row.original.latest} /> },
    { header: "Joined", cell: ({ row }) => formatDate(row.original.joinedAt) },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="text-right">
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/members/${row.original.id}`}>View</Link>
          </Button>
        </div>
      ),
    },
  ]

  return (
    <DataTable
      columns={columns}
      data={members}
      total={total}
      page={page}
      pageSize={pageSize}
      getRowId={(m) => m.id}
      renderCard={(m) => (
        <Link
          href={`/members/${m.id}`}
          className="flex items-center gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/50"
        >
          <MemberAvatar name={m.name} photoUrl={m.photoUrl} size="md" className="self-start" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{m.name}</p>
                <p className="text-sm text-muted-foreground" data-numeric>
                  <span className="font-mono">{m.memberCode}</span> · {m.phone}
                </p>
              </div>
              <MemberStatusBadge status={m.status} />
            </div>
            <div className="text-sm">
              <PlanCell latest={m.latest} />
            </div>
          </div>
          <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}
    />
  )
}
