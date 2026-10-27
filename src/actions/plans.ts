"use server"

import { ActionError, createAction } from "@/lib/action"
import { db } from "@/lib/db"
import { toPaise } from "@/lib/format"
import { planIdSchema, planSchema, updatePlanSchema } from "@/schemas/plan"

export const createPlan = createAction({
  permission: "memberships:create",
  schema: planSchema,
  async handler(input) {
    return db.membershipPlan.create({
      data: { ...input, price: toPaise(input.price) },
      select: { id: true },
    })
  },
  log: (input, data) => ({ action: "plan.create", entity: "plan", entityId: data.id, meta: { name: input.name } }),
  revalidate: ["/memberships"],
})

export const updatePlan = createAction({
  permission: "memberships:update",
  schema: updatePlanSchema,
  async handler({ id, ...input }) {
    await db.membershipPlan.update({
      where: { id },
      data: { ...input, price: toPaise(input.price) },
    })
  },
  log: (input) => ({ action: "plan.update", entity: "plan", entityId: input.id, meta: { name: input.name, isActive: input.isActive } }),
  revalidate: ["/memberships"],
})

export const deletePlan = createAction({
  permission: "memberships:delete",
  schema: planIdSchema,
  async handler({ id }) {
    const used = await db.memberMembership.count({ where: { planId: id } })
    if (used > 0) {
      throw new ActionError("This plan has been sold before. Mark it inactive instead of deleting it.")
    }
    await db.membershipPlan.delete({ where: { id } })
  },
  log: (input) => ({ action: "plan.delete", entity: "plan", entityId: input.id }),
  revalidate: ["/memberships"],
})
