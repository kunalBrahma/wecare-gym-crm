"use server"

import { ActionError, createAction } from "@/lib/action"
import { db } from "@/lib/db"
import { addDays, dateInputToIST, formatDate, lastValidDay, toPaise } from "@/lib/format"
import { syncMemberStatuses } from "@/lib/members"
import { assignMembershipSchema } from "@/schemas/membership"

/**
 * Assigns a plan to a member, or renews one: a renewal is simply a new
 * membership starting when the previous one ends. Records the payment in
 * the same transaction.
 */
export const assignMembership = createAction({
  permission: "memberships:create",
  schema: assignMembershipSchema,
  async handler(input) {
    const [member, plan] = await Promise.all([
      db.member.findFirst({ where: { id: input.memberId, deletedAt: null }, select: { id: true } }),
      db.membershipPlan.findUnique({ where: { id: input.planId } }),
    ])
    if (!member) throw new ActionError("Member not found.")
    if (!plan || !plan.isActive) throw new ActionError("That plan is not available.")

    const startDate = dateInputToIST(input.startDate)
    const endDate = addDays(startDate, plan.durationDays)

    const overlap = await db.memberMembership.findFirst({
      where: { memberId: member.id, startDate: { lt: endDate }, endDate: { gt: startDate } },
      orderBy: { endDate: "desc" },
      select: { endDate: true },
    })
    if (overlap) {
      throw new ActionError(
        `This overlaps a membership valid until ${formatDate(lastValidDay(overlap.endDate))}. Start on ${formatDate(overlap.endDate)} or later.`,
      )
    }

    const amount = toPaise(input.amount)
    const membership = await db.$transaction(async (tx) => {
      const created = await tx.memberMembership.create({
        data: { memberId: member.id, planId: plan.id, startDate, endDate, price: plan.price },
        select: { id: true },
      })
      if (amount > 0) {
        await tx.payment.create({
          data: {
            memberId: member.id,
            membershipId: created.id,
            amount,
            method: input.method,
            note: input.note,
          },
        })
      }
      return created
    })

    await syncMemberStatuses(member.id)
    return { id: membership.id, planName: plan.name }
  },
  log: (input, data) => ({
    action: "membership.create",
    entity: "membership",
    entityId: data.id,
    meta: { memberId: input.memberId, plan: data.planName, startDate: input.startDate, amount: toPaise(input.amount), method: input.method },
  }),
  revalidate: (input) => ["/members", `/members/${input.memberId}`, "/memberships"],
})
