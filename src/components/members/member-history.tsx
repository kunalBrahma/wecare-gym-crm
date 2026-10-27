import type * as React from "react"

import { Badge } from "@/components/ui/badge"
import type { PaymentMethod } from "@/generated/prisma/enums"
import { PAYMENT_METHOD_LABELS } from "@/lib/constants"
import { formatDate, formatDateTime, formatINR, formatTime, lastValidDay } from "@/lib/format"

function HistoryList({ children }: { children: React.ReactNode }) {
  return <ol className="divide-y rounded-lg border">{children}</ol>
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{children}</p>
}

export type MembershipItem = { id: string; planName: string; startDate: Date; endDate: Date; price: number }

export function MembershipHistory({ items, now }: { items: MembershipItem[]; now: Date }) {
  if (items.length === 0) return <Empty>No memberships yet.</Empty>
  return (
    <HistoryList>
      {items.map((m) => {
        const state = m.startDate > now ? "Upcoming" : m.endDate > now ? "Current" : "Ended"
        return (
          <li key={m.id} className="flex items-start justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="font-medium">{m.planName}</p>
              <p className="text-sm text-muted-foreground" data-numeric>
                {formatDate(m.startDate)} – {formatDate(lastValidDay(m.endDate))}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Badge variant={state === "Current" ? "default" : state === "Upcoming" ? "secondary" : "outline"}>
                {state}
              </Badge>
              <span className="text-sm text-muted-foreground" data-numeric>
                {formatINR(m.price)}
              </span>
            </div>
          </li>
        )
      })}
    </HistoryList>
  )
}

export type PaymentItem = {
  id: string
  amount: number
  method: PaymentMethod
  paidAt: Date
  note: string | null
  planName: string | null
}

export function PaymentHistory({ items }: { items: PaymentItem[] }) {
  if (items.length === 0) return <Empty>No payments recorded.</Empty>
  return (
    <HistoryList>
      {items.map((p) => (
        <li key={p.id} className="flex items-start justify-between gap-4 p-4">
          <div className="min-w-0">
            <p className="font-medium" data-numeric>
              {formatINR(p.amount)}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {PAYMENT_METHOD_LABELS[p.method]}
              {p.planName && ` · ${p.planName}`}
              {p.note && ` · ${p.note}`}
            </p>
          </div>
          <span className="shrink-0 text-sm text-muted-foreground" data-numeric>
            {formatDateTime(p.paidAt)}
          </span>
        </li>
      ))}
    </HistoryList>
  )
}

export type AttendanceItem = { id: string; checkIn: Date; checkOut: Date | null }

export function AttendanceHistory({ items }: { items: AttendanceItem[] }) {
  if (items.length === 0) return <Empty>No visits recorded yet.</Empty>
  return (
    <HistoryList>
      {items.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-4 p-4">
          <p className="font-medium">{formatDate(a.checkIn, "EEE, dd MMM yyyy")}</p>
          <span className="text-sm text-muted-foreground" data-numeric>
            {formatTime(a.checkIn)} – {a.checkOut ? formatTime(a.checkOut) : "in gym"}
          </span>
        </li>
      ))}
    </HistoryList>
  )
}
