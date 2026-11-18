import { z } from "zod"

import { dateString, id, optionalText, paymentMethod, rupees } from "@/schemas/common"

export const assignMembershipSchema = z.object({
  memberId: id,
  planId: z.string({ error: "Choose a plan" }).min(1, "Choose a plan"),
  startDate: dateString,
  amount: rupees,
  method: paymentMethod,
  note: optionalText(200),
})
export type AssignMembershipInput = z.input<typeof assignMembershipSchema>
