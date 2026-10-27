import { z } from "zod"

import { AttendanceStatus } from "@/generated/prisma/enums"
import { dateString, id, optionalText } from "@/schemas/common"

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time")
const optionalTime = z.union([time, z.literal("")]).optional()

export const checkInSearchSchema = z.object({ q: z.string().trim().min(1).max(60) })
export const memberIdSchema = z.object({ memberId: id })
export const attendanceIdSchema = z.object({ id })
export const employeeIdSchema = z.object({ employeeId: id })

export const correctMemberAttendanceSchema = z
  .object({ id, checkIn: time, checkOut: optionalTime })
  .refine((v) => !v.checkOut || v.checkOut > v.checkIn, {
    message: "Check-out must be after check-in",
    path: ["checkOut"],
  })
export type CorrectMemberAttendanceInput = z.input<typeof correctMemberAttendanceSchema>

export const markEmployeeSchema = z.object({
  employeeId: id,
  date: dateString,
  status: z.enum(AttendanceStatus),
})

export const correctEmployeeAttendanceSchema = z
  .object({
    employeeId: id,
    date: dateString,
    status: z.enum(AttendanceStatus),
    checkIn: optionalTime,
    checkOut: optionalTime,
    note: optionalText(200),
  })
  .refine((v) => !v.checkOut || Boolean(v.checkIn), {
    message: "Add a check-in time first",
    path: ["checkOut"],
  })
  .refine((v) => !v.checkOut || !v.checkIn || v.checkOut > v.checkIn, {
    message: "Check-out must be after check-in",
    path: ["checkOut"],
  })
export type CorrectEmployeeAttendanceInput = z.input<typeof correctEmployeeAttendanceSchema>
