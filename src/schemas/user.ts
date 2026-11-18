import { z } from "zod"

import { isPermissionKey, type PermissionKey } from "@/lib/permissions"

const id = z.string().min(1)

const name = z.string().trim().min(2, "Name must be at least 2 characters").max(80)
const email = z.email("Enter a valid email").trim().toLowerCase()
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")

export const permissionKeysSchema = z
  .array(z.custom<PermissionKey>((v) => typeof v === "string" && isPermissionKey(v), "Unknown permission"))
  .transform((keys) => [...new Set(keys)])

export const createSubAdminSchema = z.object({
  name,
  email,
  password,
  permissions: permissionKeysSchema,
})
export type CreateSubAdminInput = z.input<typeof createSubAdminSchema>

export const updateUserDetailsSchema = z.object({ id, name, email })
export type UpdateUserDetailsInput = z.input<typeof updateUserDetailsSchema>

export const updatePermissionsSchema = z.object({ id, permissions: permissionKeysSchema })

export const setUserActiveSchema = z.object({ id, isActive: z.boolean() })

export const resetPasswordSchema = z
  .object({ id, password, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>
