import { z } from "zod"

import { id, optionalText, rupees } from "@/schemas/common"

export const planSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  durationDays: z
    .number({ error: "Enter the number of days" })
    .int("Whole days only")
    .min(1, "At least 1 day")
    .max(1825, "At most 5 years"),
  price: rupees,
  description: optionalText(200),
  isActive: z.boolean(),
})
export type PlanInput = z.input<typeof planSchema>

export const updatePlanSchema = planSchema.extend({ id })
export const planIdSchema = z.object({ id })
