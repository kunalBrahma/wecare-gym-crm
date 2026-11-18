"use server"

import { Prisma } from "@/generated/prisma/client"
import { ActionError, createAction } from "@/lib/action"
import { dayValue, memberMarkEligibility, membershipOnDayWhere, todayInput } from "@/lib/attendance"
import type { CurrentUser } from "@/lib/dal"
import { db } from "@/lib/db"
import { formatTime } from "@/lib/format"
import { can } from "@/lib/permissions"
import { photoUrl } from "@/lib/uploads"
import { markEmployeeSchema, markMemberSchema, memberSearchSchema } from "@/schemas/attendance"

/**
 * Today needs attendance:create (checked by the action); a past day needs
 * attendance:update too. Returns whether this is a correction of a past day.
 */
function checkMarkDate(date: string, user: CurrentUser): boolean {
  const today = todayInput()
  if (date > today) throw new ActionError("You cannot mark attendance for a future date.")
  const isCorrection = date < today
  if (isCorrection && !can(user, "attendance:update")) {
    throw new ActionError("You need permission to edit past attendance.")
  }
  return isCorrection
}

export type MarkCandidate = {
  id: string
  name: string
  memberCode: string
  phone: string
  photoUrl: string | null
  planName: string | null
  canMark: boolean
  reason: string | null
}

/** Members matching name, phone or code, with whether each can be marked present on `date`. */
export const searchMembersToMark = createAction({
  permission: "attendance:create",
  schema: memberSearchSchema,
  async handler({ q, date }): Promise<MarkCandidate[]> {
    const day = dayValue(date)
    const digits = q.replace(/\D/g, "")
    const members = await db.member.findMany({
      where: {
        deletedAt: null,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { memberCode: { contains: q, mode: "insensitive" } },
          ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
        ],
      },
      orderBy: { name: "asc" },
      take: 8,
      select: {
        id: true,
        name: true,
        memberCode: true,
        phone: true,
        photo: true,
        status: true,
        memberships: {
          where: membershipOnDayWhere(day),
          take: 1,
          select: { plan: { select: { name: true } } },
        },
        attendance: { where: { date: day }, take: 1, select: { markedAt: true } },
      },
    })

    return members.map((m) => {
      const marked = m.attendance[0]
      const plan = m.memberships[0]?.plan.name ?? null
      const reason = marked
        ? `Marked present at ${formatTime(marked.markedAt)}`
        : m.status === "FROZEN"
          ? "Membership is frozen"
          : !plan
            ? "No active membership"
            : null
      return {
        id: m.id,
        name: m.name,
        memberCode: m.memberCode,
        phone: m.phone,
        photoUrl: photoUrl("members", m.photo),
        planName: plan,
        canMark: reason === null,
        reason,
      }
    })
  },
})

export const markMemberPresent = createAction({
  permission: "attendance:create",
  schema: markMemberSchema,
  async handler({ memberId, date }, { user }) {
    const isCorrection = checkMarkDate(date, user)
    const day = dayValue(date)
    const eligibility = await memberMarkEligibility(db, memberId, day)
    if (!eligibility.ok) throw new ActionError(eligibility.reason)
    try {
      const row = await db.memberAttendance.create({
        data: {
          memberId,
          date: day,
          markedAt: new Date(),
          ...(isCorrection && { editedById: user.id, editedAt: new Date() }),
        },
        select: { id: true, member: { select: { name: true } } },
      })
      return { id: row.id, name: row.member.name }
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ActionError("Already marked present.")
      }
      throw error
    }
  },
  log: (input, data) => ({
    action: "attendance.mark",
    entity: "member",
    entityId: input.memberId,
    meta: { attendanceId: data.id, date: input.date, status: "PRESENT" },
  }),
  revalidate: (input) => ["/attendance", `/members/${input.memberId}`],
})

/** Removes a member's present mark for the day, so they count as absent. */
export const unmarkMember = createAction({
  permission: "attendance:delete",
  schema: markMemberSchema,
  async handler({ memberId, date }) {
    const day = dayValue(date)
    const row = await db.memberAttendance.findUnique({
      where: { memberId_date: { memberId, date: day } },
      select: { id: true, markedAt: true },
    })
    if (!row) throw new ActionError("This member is not marked present.")
    await db.memberAttendance.delete({ where: { id: row.id } })
    return { markedAt: row.markedAt.toISOString() }
  },
  log: (input, data) => ({
    action: "attendance.unmark",
    entity: "member",
    entityId: input.memberId,
    meta: { date: input.date, markedAt: data.markedAt },
  }),
  revalidate: (input) => ["/attendance", `/members/${input.memberId}`],
})

/** Sets an employee's Present/Absent for the day and saves the time of marking. */
export const markEmployeeAttendance = createAction({
  permission: "attendance:create",
  schema: markEmployeeSchema,
  async handler({ employeeId, date, status }, { user }) {
    const isCorrection = checkMarkDate(date, user)
    const employee = await db.employee.findFirst({
      where: { id: employeeId, deletedAt: null },
      select: { name: true, status: true },
    })
    if (!employee) throw new ActionError("Employee not found.")
    if (employee.status === "TERMINATED") throw new ActionError(`${employee.name} is marked terminated.`)

    const day = dayValue(date)
    const now = new Date()
    const before = await db.employeeAttendance.findUnique({
      where: { employeeId_date: { employeeId, date: day } },
      select: { status: true },
    })
    const data = { status, markedAt: now, ...(isCorrection && { editedById: user.id, editedAt: now }) }
    await db.employeeAttendance.upsert({
      where: { employeeId_date: { employeeId, date: day } },
      create: { employeeId, date: day, ...data },
      update: data,
    })
    return { before: before?.status ?? null }
  },
  log: (input, data) => ({
    action: "attendance.mark",
    entity: "employee",
    entityId: input.employeeId,
    meta: { date: input.date, before: data.before, after: input.status },
  }),
  revalidate: (input) => ["/attendance", `/employees/${input.employeeId}`],
})
