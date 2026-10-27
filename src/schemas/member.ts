import { z } from "zod"

import { GENDERS } from "@/lib/constants"
import {
  dateString,
  id,
  optionalDateString,
  optionalEmail,
  optionalPhone,
  optionalText,
  phone,
} from "@/schemas/common"

/** Today's date as "yyyy-MM-dd" in IST, so the check matches what the user sees. */
function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())
}

export const memberSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone,
  email: optionalEmail,
  gender: z.union([z.enum(GENDERS), z.literal("")]).optional(),
  dateOfBirth: optionalDateString.refine((v) => !v || v <= todayIST(), "Date of birth cannot be in the future"),
  address: optionalText(300),
  emergencyName: optionalText(80),
  emergencyPhone: optionalPhone,
  joinedAt: dateString.refine((v) => v <= todayIST(), "Joined date cannot be in the future"),
})
export type MemberInput = z.input<typeof memberSchema>

export const updateMemberSchema = memberSchema.extend({ id })
export const memberIdSchema = z.object({ id })

export const memberPhotoSchema = z.object({
  id,
  photo: z.instanceof(File, { message: "Choose a photo" }),
})
