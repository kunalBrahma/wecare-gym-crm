import { z } from "zod"

import { optionalEmail, optionalPhone, optionalText } from "@/schemas/common"

export const gymSettingsSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  phone: optionalPhone,
  email: optionalEmail,
  address: optionalText(300),
})
export type GymSettingsInput = z.input<typeof gymSettingsSchema>

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be at most 72 characters"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: "Choose a password different from the current one",
    path: ["newPassword"],
  })
export type ChangePasswordInput = z.input<typeof changePasswordSchema>
