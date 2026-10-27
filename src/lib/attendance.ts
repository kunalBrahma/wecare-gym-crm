import "server-only"

import { Prisma } from "@/generated/prisma/client"
import { istDateOnly, istStartOfDay, toIST } from "@/lib/format"
import { currentMembershipWhere } from "@/lib/members"

/** "yyyy-MM-dd" (IST day) -> the `@db.Date` value stored for that day (UTC midnight). */
export function dayValue(date: string): Date {
  const [y, m, d] = date.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** UTC instant for "HH:mm" IST on the IST day stored as `day` (a `@db.Date`). */
export function istTimeOn(day: Date, time: string): Date {
  const [h, min] = time.split(":").map(Number)
  const start = istStartOfDay(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate())
  return new Date(start.getTime() + (h * 60 + min) * 60_000)
}

export function todayValue(): Date {
  return istDateOnly(new Date())
}

/** Last instant of the IST day stored as `day`. */
function endOfIstDay(day: Date): Date {
  const start = istStartOfDay(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate())
  return new Date(start.getTime() + 24 * 60 * 60_000 - 1000)
}

/**
 * Check-ins left open on an earlier day (someone forgot to check out) are
 * closed at the end of that day so they never block a new check-in.
 * Returns the ids that were closed so the caller can log them.
 */
export async function closeStaleMemberCheckIns(
  tx: Prisma.TransactionClient,
  memberId?: string,
): Promise<string[]> {
  const stale = await tx.memberAttendance.findMany({
    where: { checkOut: null, date: { lt: todayValue() }, ...(memberId && { memberId }) },
    select: { id: true, date: true },
  })
  for (const row of stale) {
    await tx.memberAttendance.update({ where: { id: row.id }, data: { checkOut: endOfIstDay(row.date) } })
  }
  return stale.map((row) => row.id)
}

export type CheckInEligibility = { ok: true } | { ok: false; reason: string }

/** Whether a member may check in right now. */
export async function memberCheckInEligibility(
  tx: Prisma.TransactionClient,
  memberId: string,
): Promise<CheckInEligibility> {
  const member = await tx.member.findFirst({
    where: { id: memberId, deletedAt: null },
    select: {
      status: true,
      memberships: { where: currentMembershipWhere(), take: 1, select: { id: true } },
      attendance: { where: { checkOut: null }, take: 1, select: { id: true } },
    },
  })
  if (!member) return { ok: false, reason: "Member not found." }
  if (member.status === "FROZEN") return { ok: false, reason: "Membership is frozen." }
  if (member.memberships.length === 0) return { ok: false, reason: "No active membership. Renew to check in." }
  if (member.attendance.length > 0) return { ok: false, reason: "Already checked in." }
  return { ok: true }
}

/** True when Postgres aborted a serializable transaction because of a concurrent write. */
export function isSerializationFailure(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034"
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
