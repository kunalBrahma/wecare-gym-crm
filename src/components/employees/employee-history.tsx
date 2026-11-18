import type * as React from "react"
import { CircleDashedIcon } from "lucide-react"
import { cn } from "cn"

import { AttendanceStatusPill } from "@/components/attendance/status-pill"
import type { AttendanceStatus, PaymentMethod } from "@/generated/prisma/enums"
import { MONTH_NAMES, PAYMENT_METHOD_LABELS } from "@/lib/constants"
import { formatDate, formatDay, formatINR, formatTime } from "@/lib/format"

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{children}</p>
}

export type EmployeeAttendanceDay = {
  date: Date
  record: { markedAt: Date; status: AttendanceStatus } | null
}

/** Every day in the window, newest first. Days without a record show as "Not marked". */
export function EmployeeAttendanceHistory({ days }: { days: EmployeeAttendanceDay[] }) {
  if (days.length === 0) return <Empty>No attendance recorded yet.</Empty>
  return (
    <ol className="divide-y overflow-hidden rounded-lg border">
      {days.map(({ date, record }) => (
        <li
          key={date.getTime()}
          className={cn(
            "flex items-center justify-between gap-4 border-l-4 p-4",
            !record && "border-l-transparent",
            record?.status === "PRESENT" && "border-l-success bg-success/5",
            record?.status === "ABSENT" && "border-l-destructive bg-destructive/5",
          )}
        >
          <div className="min-w-0">
            <p className="font-medium">{formatDay(date, "EEE, dd MMM yyyy")}</p>
            <p className="truncate text-sm text-muted-foreground" data-numeric>
              {record ? `Marked at ${formatTime(record.markedAt)}` : "No attendance recorded"}
            </p>
          </div>
          {record ? (
            <AttendanceStatusPill status={record.status} />
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <CircleDashedIcon className="size-3.5" />
              Not marked
            </span>
          )}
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
