import "server-only"

import { todayValue } from "@/lib/attendance"
import { EXPIRING_WINDOW_DAYS } from "@/lib/constants"
import { db } from "@/lib/db"
import { addDays } from "@/lib/format"
import { currentMembershipWhere } from "@/lib/members"

/** Daily member check-ins for the last `days` IST days, oldest first (zero-filled). */
export async function attendanceTrend(days = 30): Promise<{ date: string; label: string; visits: number }[]> {
  const today = todayValue()
  const start = new Date(today.getTime() - (days - 1) * 86_400_000)
  const rows = await db.memberAttendance.groupBy({
    by: ["date"],
    where: { date: { gte: start, lte: today } },
    _count: true,
  })
  const counts = new Map(rows.map((r) => [r.date.toISOString().slice(0, 10), r._count]))
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(start.getTime() + i * 86_400_000)
    const key = day.toISOString().slice(0, 10)
    return {
      date: key,
      label: day.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }),
      visits: counts.get(key) ?? 0,
    }
  })
}

/** Members whose last membership ends within the window, with no renewal lined up. Soonest first. */
export async function expiringMemberships(limit = 6) {
  const now = new Date()
  const soon = addDays(now, EXPIRING_WINDOW_DAYS)
  const members = await db.member.findMany({
    where: {
      deletedAt: null,
      memberships: { some: { endDate: { gt: now, lte: soon } }, none: { endDate: { gt: soon } } },
    },
    take: 50,
    select: {
      id: true,
      name: true,
      memberCode: true,
      phone: true,
      photo: true,
      memberships: {
        where: { endDate: { gt: now, lte: soon } },
        orderBy: { endDate: "desc" },
        take: 1,
        select: { endDate: true, plan: { select: { name: true } } },
      },
    },
  })
  const sorted = members
    .filter((m) => m.memberships[0])
    .sort((a, b) => a.memberships[0].endDate.getTime() - b.memberships[0].endDate.getTime())
  return { total: sorted.length, items: sorted.slice(0, limit) }
}

export async function memberCounts() {
  const now = new Date()
  const [active, total, newThisMonth] = await Promise.all([
    db.member.count({ where: { deletedAt: null, memberships: { some: currentMembershipWhere(now) } } }),
    db.member.count({ where: { deletedAt: null } }),
    db.member.count({ where: { deletedAt: null, joinedAt: { gte: addDays(now, -30) } } }),
  ])
  return { active, total, newThisMonth }
}

export async function todayAttendance() {
  const today = todayValue()
  const [visits, inGym, staffPresent, staffTotal] = await Promise.all([
    db.memberAttendance.count({ where: { date: today } }),
    db.memberAttendance.count({ where: { date: today, checkOut: null } }),
    db.employeeAttendance.count({ where: { date: today, status: "PRESENT", employee: { deletedAt: null } } }),
    db.employee.count({ where: { deletedAt: null, status: { not: "TERMINATED" } } }),
  ])
  return { visits, inGym, staffPresent, staffTotal }
}
