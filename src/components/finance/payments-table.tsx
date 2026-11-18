"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable } from "@/components/shared/data-table"
import type { PaymentMethod } from "@/generated/prisma/enums"
import { PAYMENT_METHOD_LABELS } from "@/lib/constants"
import { formatDateTime, formatINR } from "@/lib/format"

export type PaymentRow = {
  id: string
  amount: number
  method: PaymentMethod
  paidAt: string
  note: string | null
  memberId: string
  memberName: string
  memberCode: string
  planName: string | null
}

export function PaymentsTable({
  payments,
  total,
  page,
  pageSize,
}: {
  payments: PaymentRow[]
  total: number
  page: number
  pageSize: number
}) {
  const columns: ColumnDef<PaymentRow>[] = [
    { header: "Paid on", cell: ({ row }) => formatDateTime(row.original.paidAt) },
    {
      header: "Member",
      cell: ({ row }) => (
        <div className="min-w-0">
          <Link href={`/members/${row.original.memberId}`} className="font-medium hover:underline">
            {row.original.memberName}
          </Link>
          <p className="font-mono text-sm text-muted-foreground">{row.original.memberCode}</p>
        </div>
      ),
    },
    {
      header: "For",
      cell: ({ row }) => (
        <div className="min-w-0">
          <p>{row.original.planName ?? "Other"}</p>
          {row.original.note && <p className="truncate text-muted-foreground">{row.original.note}</p>}
        </div>
      ),
    },
    { header: "Method", cell: ({ row }) => PAYMENT_METHOD_LABELS[row.original.method] },
    {
      id: "amount",
      header: () => <span className="block text-right">Amount</span>,
      cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.amount)}</span>,
    },
  ]

  return (
    <DataTable
      columns={columns}
      data={payments}
      total={total}
      page={page}
      pageSize={pageSize}
      getRowId={(p) => p.id}
      renderCard={(p) => (
        <Link href={`/members/${p.memberId}`} className="flex flex-col gap-1 rounded-lg border p-4 hover:bg-muted/50">
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium">{p.memberName}</p>
            <p className="font-semibold" data-numeric>
              {formatINR(p.amount)}
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            {p.planName ?? "Other"} · {PAYMENT_METHOD_LABELS[p.method]} · {formatDateTime(p.paidAt)}
          </p>
        </Link>
      )}
    />
  )
}
