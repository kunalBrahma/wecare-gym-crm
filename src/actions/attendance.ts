"use server"

import { ActionError, createAction } from "@/lib/action"
import {
  closeStaleMemberCheckIns,
  dayValue,
  isSerializationFailure,
  istTimeOn,
  memberCheckInEligibility,
  todayInput,
  todayValue,
} from "@/lib/attendance"
import { db } from "@/lib/db"
import { formatTime } from "@/lib/format"
import { currentMembershipWhere } from "@/lib/members"
import { can } from "@/lib/permissions"
import { photoUrl } from "@/lib/uploads"
import {
  attendanceIdSchema,
  checkInSearchSchema,
  correctEmployeeAttendanceSchema,
  correctMemberAttendanceSchema,
  employeeIdSchema,
  markEmployeeSchema,
  memberIdSchema,
} from "@/schemas/attendance"

export type CheckInCandidate = {
  id: string
  name: string
  memberCode: string
  phone: string
  photoUrl: string | null
  planName: string | null
  canCheckIn: boolean
  reason: string | null
}

/** Members matching name, phone or code, with whether each can check in now. */
export const searchCheckInCandidates = createAction({
  permission: "attendance:create",
  schema: checkInSearchSchema,
  async handler({ q }): Promise<CheckInCandidate[]> {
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
          where: currentMembershipWhere(),
          take: 1,
          select: { plan: { select: { name: true } } },
        },
        attendance: { where: { checkOut: null, date: todayValue() }, take: 1, select: { checkIn: true } },
      },
    })

    return members.map((m) => {
      const open = m.attendance[0]
      const plan = m.memberships[0]?.plan.name ?? null
      const reason = open
        ? `Checked in at ${formatTime(open.checkIn)}`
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
        canCheckIn: reason === null,
        reason,
      }
    })
  },
})

export const memberCheckIn = createAction({
  permission: "attendance:create",
  schema: memberIdSchema,
  async handler({ memberId }) {
    try {
      // Serializable: two desks checking in the same member at once cannot both succeed.
      return await db.$transaction(
        async (tx) => {
          const closed = await closeStaleMemberCheckIns(tx, memberId)
          const eligibility = await memberCheckInEligibility(tx, memberId)
          if (!eligibility.ok) throw new ActionError(eligibility.reason)
          const row = await tx.memberAttendance.create({
            data: { memberId, checkIn: new Date(), date: todayValue() },
            select: { id: true, member: { select: { name: true } } },
          })
          return { id: row.id, name: row.member.name, autoClosed: closed.length }
        },
        { isolationLevel: "Serializable" },
      )
    } catch (error) {
      if (isSerializationFailure(error)) throw new ActionError("Already checked in.")
      throw error
    }
  },
  log: (input, data) => ({
    action: "attendance.check_in",
    entity: "member",
    entityId: input.memberId,
    meta: { attendanceId: data.id, autoClosedStale: data.autoClosed },
  }),
  revalidate: (input) => ["/attendance", `/members/${input.memberId}`],
})

export const memberCheckOut = createAction({
  permission: "attendance:create",
  schema: attendanceIdSchema,
  async handler({ id }) {
    const row = await db.memberAttendance.findUnique({ where: { id }, select: { checkOut: true, memberId: true } })
    if (!row) throw new ActionError("Check-in not found.")
    if (row.checkOut) throw new ActionError("Already checked out.")
    await db.memberAttendance.update({ where: { id }, data: { checkOut: new Date() } })
    return { memberId: row.memberId }
  },
  log: (input, data) => ({
    action: "attendance.check_out",
    entity: "member",
    entityId: data.memberId,
    meta: { attendanceId: input.id },
  }),
  revalidate: (_input, data) => ["/attendance", `/members/${data.memberId}`],
})

export const correctMemberAttendance = createAction({
  permission: "attendance:update",
  schema: correctMemberAttendanceSchema,
  async handler({ id, checkIn, checkOut }, { user }) {
    const row = await db.memberAttendance.findUnique({ where: { id } })
    if (!row) throw new ActionError("Check-in not found.")
    const newCheckIn = istTimeOn(row.date, checkIn)
    const newCheckOut = checkOut ? istTimeOn(row.date, checkOut) : null
    const now = new Date()
    if (newCheckIn > now || (newCheckOut && newCheckOut > now)) throw new ActionError("Times cannot be in the future.")
    if (!newCheckOut && row.date < todayValue()) throw new ActionError("Add a check-out time for a past day.")

    await db.memberAttendance.update({
      where: { id },
      data: { checkIn: newCheckIn, checkOut: newCheckOut, editedById: user.id, editedAt: now },
    })
    return {
      memberId: row.memberId,
      before: { checkIn: row.checkIn.toISOString(), checkOut: row.checkOut?.toISOString() ?? null },
      after: { checkIn: newCheckIn.toISOString(), checkOut: newCheckOut?.toISOString() ?? null },
    }
  },
  log: (input, data) => ({
    action: "attendance.correct",
    entity: "member",
    entityId: data.memberId,
    meta: { attendanceId: input.id, before: data.before, after: data.after },
  }),
  revalidate: (_input, data) => ["/attendance", `/members/${data.memberId}`],
})

export const deleteMemberAttendance = createAction({
  permission: "attendance:delete",
  schema: attendanceIdSchema,
  async handler({ id }) {
    const row = await db.memberAttendance.findUnique({ where: { id }, select: { memberId: true, checkIn: true } })
    if (!row) throw new ActionError("Check-in not found.")
    await db.memberAttendance.delete({ where: { id } })
    return { memberId: row.memberId, checkIn: row.checkIn.toISOString() }
  },
  log: (input, data) => ({
    action: "attendance.delete",
    entity: "member",
    entityId: data.memberId,
    meta: { attendanceId: input.id, checkIn: data.checkIn },
  }),
  revalidate: (_input, data) => ["/attendance", `/members/${data.memberId}`],
})

async function activeEmployee(employeeId: string) {
  const employee = await db.employee.findFirst({
    where: { id: employeeId, deletedAt: null },
    select: { name: true, status: true },
  })
  if (!employee) throw new ActionError("Employee not found.")
  if (employee.status === "TERMINATED") throw new ActionError(`${employee.name} is marked terminated.`)
  return employee
}

export const employeeCheckIn = createAction({
  permission: "attendance:create",
  schema: employeeIdSchema,
  async handler({ employeeId }) {
    const employee = await activeEmployee(employeeId)
    const date = todayValue()
    const existing = await db.employeeAttendance.findUnique({ where: { employeeId_date: { employeeId, date } } })
    if (existing?.checkIn) throw new ActionError(`${employee.name} already checked in at ${formatTime(existing.checkIn)}.`)
    await db.employeeAttendance.upsert({
      where: { employeeId_date: { employeeId, date } },
      create: { employeeId, date, checkIn: new Date(), status: "PRESENT" },
      update: { checkIn: new Date(), status: "PRESENT" },
    })
    return { name: employee.name }
  },
  log: (input) => ({ action: "attendance.check_in", entity: "employee", entityId: input.employeeId }),
  revalidate: (input) => ["/attendance", `/employees/${input.employeeId}`],
})

export const employeeCheckOut = createAction({
  permission: "attendance:create",
  schema: employeeIdSchema,
  async handler({ employeeId }) {
    const date = todayValue()
    const row = await db.employeeAttendance.findUnique({ where: { employeeId_date: { employeeId, date } } })
    if (!row?.checkIn) throw new ActionError("Not checked in today.")
    if (row.checkOut) throw new ActionError("Already checked out.")
    await db.employeeAttendance.update({ where: { id: row.id }, data: { checkOut: new Date() } })
  },
  log: (input) => ({ action: "attendance.check_out", entity: "employee", entityId: input.employeeId }),
  revalidate: (input) => ["/attendance", `/employees/${input.employeeId}`],
})

/** Sets the day's status. Today needs attendance:create; changing a past day needs attendance:update. */
export const markEmployeeAttendance = createAction({
  permission: "attendance:create",
  schema: markEmployeeSchema,
  async handler({ employeeId, date, status }, { user }) {
    const today = todayInput()
    if (date > today) throw new ActionError("You cannot mark attendance for a future date.")
    const isCorrection = date < today
    if (isCorrection && !can(user, "attendance:update")) {
      throw new ActionError("You need permission to edit past attendance.")
    }
    await activeEmployee(employeeId)

    const day = dayValue(date)
    const clearTimes = status === "ABSENT"
    const before = await db.employeeAttendance.findUnique({ where: { employeeId_date: { employeeId, date: day } } })
    await db.employeeAttendance.upsert({
      where: { employeeId_date: { employeeId, date: day } },
      create: { employeeId, date: day, status, ...(isCorrection && { editedById: user.id, editedAt: new Date() }) },
      update: {
        status,
        ...(clearTimes && { checkIn: null, checkOut: null }),
        ...(isCorrection && { editedById: user.id, editedAt: new Date() }),
      },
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

export const correctEmployeeAttendance = createAction({
  permission: "attendance:update",
  schema: correctEmployeeAttendanceSchema,
  async handler({ employeeId, date, status, checkIn, checkOut, note }, { user }) {
    if (date > todayInput()) throw new ActionError("You cannot edit a future date.")
    await activeEmployee(employeeId)
    const day = dayValue(date)
    const newCheckIn = checkIn ? istTimeOn(day, checkIn) : null
    const newCheckOut = checkOut ? istTimeOn(day, checkOut) : null
    const now = new Date()
    if ((newCheckIn && newCheckIn > now) || (newCheckOut && newCheckOut > now)) {
      throw new ActionError("Times cannot be in the future.")
    }

    const before = await db.employeeAttendance.findUnique({ where: { employeeId_date: { employeeId, date: day } } })
    const data = {
      status,
      checkIn: newCheckIn,
      checkOut: newCheckOut,
      note: note ?? null,
      editedById: user.id,
      editedAt: now,
    }
    await db.employeeAttendance.upsert({
      where: { employeeId_date: { employeeId, date: day } },
      create: { employeeId, date: day, ...data },
      update: data,
    })
    return {
      before: before && {
        status: before.status,
        checkIn: before.checkIn?.toISOString() ?? null,
        checkOut: before.checkOut?.toISOString() ?? null,
        note: before.note,
      },
      after: {
        status,
        checkIn: newCheckIn?.toISOString() ?? null,
        checkOut: newCheckOut?.toISOString() ?? null,
        note: note ?? null,
      },
    }
  },
  log: (input, data) => ({
    action: "attendance.correct",
    entity: "employee",
    entityId: input.employeeId,
    meta: { date: input.date, before: data.before, after: data.after },
  }),
  revalidate: (input) => ["/attendance", `/employees/${input.employeeId}`],
})
