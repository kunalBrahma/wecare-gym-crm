import type * as React from "react"

import { Badge } from "@/components/ui/badge"
import type { AttendanceStatus, PaymentMethod } from "@/generated/prisma/enums"
import {
  ATTENDANCE_STATUS_LABELS,
  ATTENDANCE_STATUS_VARIANT,
  MONTH_NAMES,
  PAYMENT_METHOD_LABELS,
} from "@/lib/constants"
import { formatDate, formatDay, formatINR, formatTime } from "@/lib/format"

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{children}</p>
}

export type EmployeeAttendanceItem = {
  id: string
  date: Date
  checkIn: Date | null
  checkOut: Date | null
  status: AttendanceStatus
  note: string | null
}

export function EmployeeAttendanceHistory({ items }: { items: EmployeeAttendanceItem[] }) {
  if (items.length === 0) return <Empty>No attendance recorded yet.</Empty>
  return (
    <ol className="divide-y rounded-lg border">
      {items.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-4 p-4">
          <div className="min-w-0">
            <p className="font-medium">{formatDay(a.date, "EEE, dd MMM yyyy")}</p>
            <p className="truncate text-sm text-muted-foreground" data-numeric>
              {a.checkIn ? `${formatTime(a.checkIn)} – ${a.checkOut ? formatTime(a.checkOut) : "on shift"}` : "No check-in"}
              {a.note && ` · ${a.note}`}
            </p>
          </div>
          <Badge variant={ATTENDANCE_STATUS_VARIANT[a.status]}>{ATTENDANCE_STATUS_LABELS[a.status]}</Badge>
        </li>
      ))}
    </ol>
  )
}

export type SalaryPayoutItem = {
  id: string
  month: number
  year: number
  amount: number
  paidAt: Date
  method: PaymentMethod
}

export function SalaryPayoutHistory({ items }: { items: SalaryPayoutItem[] }) {
  if (items.length === 0) return <Empty>No salary payouts yet. Payouts are recorded in Finance.</Empty>
  return (
    <ol className="divide-y rounded-lg border">
      {items.map((p) => (
        <li key={p.id} className="flex items-center justify-between gap-4 p-4">
          <div className="min-w-0">
            <p className="font-medium">
              {MONTH_NAMES[p.month - 1]} {p.year}
            </p>
            <p className="text-sm text-muted-foreground">
              Paid {formatDate(p.paidAt)} · {PAYMENT_METHOD_LABELS[p.method]}
            </p>
          </div>
          <span className="font-medium" data-numeric>
            {formatINR(p.amount)}
          </span>
        </li>
      ))}
    </ol>
  )
}
