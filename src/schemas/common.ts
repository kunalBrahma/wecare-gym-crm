import { z } from "zod"

import { PAYMENT_METHODS } from "@/lib/constants"

export const id = z.string().min(1)

/** "yyyy-MM-dd" from a date picker. */
export const dateString = z
  .string({ error: "Pick a date" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")

export const optionalDateString = z.union([dateString, z.literal("")]).optional()

/** Trimmed text; empty becomes undefined. */
export function optionalText(max = 500) {
  return z
    .string()
    .trim()
    .max(max, `At most ${max} characters`)
    .optional()
    .transform((v) => (v ? v : undefined))
}

/** Indian mobile number. Accepts spaces, dashes and a +91/0 prefix; stores 10 digits. */
export const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|0)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"))

export const optionalPhone = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v.replace(/[\s-]/g, "").replace(/^(\+91|0)/, "") : undefined))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number").optional())

export const optionalEmail = z
  .union([z.email("Enter a valid email").trim().toLowerCase(), z.literal("")])
  .optional()
  .transform((v) => (v ? v : undefined))

/** Rupee amount typed in a form (converted to paise on the server). */
export const rupees = z
  .number({ error: "Enter an amount" })
  .min(0, "Amount cannot be negative")
  .max(10_000_000, "Amount is too large")
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, "At most 2 decimal places")

export const paymentMethod = z.enum(PAYMENT_METHODS, { error: "Choose a payment method" })
