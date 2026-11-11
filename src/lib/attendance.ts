import "server-only"

import type { Prisma } from "@/generated/prisma/client"
import { istDateOnly, istStartOfDay, toIST } from "@/lib/format"

/** "yyyy-MM-dd" (IST day) -> the `@db.Date` value stored for that day (UTC midnight). */
export function dayValue(date: string): Date {
  const [y, m, d] = date.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

export function todayValue(): Date {
  return istDateOnly(new Date())
}

/** Memberships that cover any part of the IST day stored as `day` (a `@db.Date`). */
export function membershipOnDayWhere(day: Date): Prisma.MemberMembershipWhereInput {
  const start = istStartOfDay(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate())
  const end = istStartOfDay(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + 1)
  return { startDate: { lt: end }, endDate: { gt: start } }
}

export type MarkEligibility = { ok: true } | { ok: false; reason: string }

/** Whether a member may be marked present on `day`. */
export async function memberMarkEligibility(
  tx: Prisma.TransactionClient,
  memberId: string,
  day: Date,
): Promise<MarkEligibility> {
  const member = await tx.member.findFirst({
    where: { id: memberId, deletedAt: null },
    select: {
      status: true,
      memberships: { where: membershipOnDayWhere(day), take: 1, select: { id: true } },
    },
  })
  if (!member) return { ok: false, reason: "Member not found." }
  if (member.status === "FROZEN") return { ok: false, reason: "Membership is frozen." }
  if (member.memberships.length === 0) return { ok: false, reason: "No active membership on this day." }
  return { ok: true }
}

/** "yyyy-MM-dd" for today in IST. */
export function todayInput(): string {
  const ist = toIST(new Date())
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${ist.getFullYear()}-${pad(ist.getMonth() + 1)}-${pad(ist.getDate())}`
}

/** `?month=yyyy-MM`, defaulting to (and never after) the current IST month. */
export function monthFromParam(value: string | undefined): { year: number; month: number; start: Date; end: Date } {
  const today = todayInput()
  const thisMonth = today.slice(0, 7)
  const chosen = value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value <= thisMonth ? value : thisMonth
  const [year, month] = chosen.split("-").map(Number)
  // `@db.Date` bounds for the month.
  return { year, month, start: new Date(Date.UTC(year, month - 1, 1)), end: new Date(Date.UTC(year, month, 1)) }
}
