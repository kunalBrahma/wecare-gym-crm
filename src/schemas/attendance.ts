import { z } from "zod"

import { AttendanceStatus } from "@/generated/prisma/enums"
import { dateString, id } from "@/schemas/common"

export const memberSearchSchema = z.object({ q: z.string().trim().min(1).max(60), date: dateString })
export const markMemberSchema = z.object({ memberId: id, date: dateString })

export const markEmployeeSchema = z.object({
  employeeId: id,
  date: dateString,
  status: z.enum(AttendanceStatus),
})
