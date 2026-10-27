import { z } from "zod"

import { EmployeeStatus } from "@/generated/prisma/enums"
import { dateString, id, optionalEmail, optionalText, phone, rupees } from "@/schemas/common"

function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())
}

export const employeeSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone,
  email: optionalEmail,
  designation: z.string().trim().min(2, "Enter a designation").max(60),
  salary: rupees,
  joinedAt: dateString.refine((v) => v <= todayIST(), "Joining date cannot be in the future"),
  address: optionalText(300),
})
export type EmployeeInput = z.input<typeof employeeSchema>

export const updateEmployeeSchema = employeeSchema.extend({ id })
export const employeeIdSchema = z.object({ id })
export const employeeStatusSchema = z.object({ id, status: z.enum(EmployeeStatus) })

export const employeePhotoSchema = z.object({
  id,
  photo: z.instanceof(File, { message: "Choose a photo" }),
})
