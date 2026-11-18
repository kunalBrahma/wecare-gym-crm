import "server-only"

import { db } from "@/lib/db"
import { formatINR } from "@/lib/format"

function idsFor(items: { entity: string; entityId: string | null }[], entity: string): string[] {
  return [...new Set(items.filter((i) => i.entity === entity && i.entityId).map((i) => i.entityId!))]
}

/** Display names for the records activity rows point at, keyed by entity id. */
export async function activityTargetNames(
  items: { entity: string; entityId: string | null }[],
): Promise<Record<string, string>> {
  const [users, members, plans, memberships, employees, categories, expenses] = await Promise.all([
    db.user.findMany({ where: { id: { in: idsFor(items, "user") } }, select: { id: true, name: true } }),
    db.member.findMany({
      where: { id: { in: idsFor(items, "member") } },
      select: { id: true, name: true, memberCode: true },
    }),
    db.membershipPlan.findMany({ where: { id: { in: idsFor(items, "plan") } }, select: { id: true, name: true } }),
    db.memberMembership.findMany({
      where: { id: { in: idsFor(items, "membership") } },
      select: { id: true, plan: { select: { name: true } }, member: { select: { name: true } } },
    }),
    db.employee.findMany({
      where: { id: { in: idsFor(items, "employee") } },
      select: { id: true, name: true, employeeCode: true },
    }),
    db.expenseCategory.findMany({ where: { id: { in: idsFor(items, "category") } }, select: { id: true, name: true } }),
    db.expense.findMany({
      where: { id: { in: idsFor(items, "expense") } },
      select: { id: true, amount: true, category: { select: { name: true } } },
    }),
  ])
  return Object.fromEntries([
    ...users.map((u) => [u.id, u.name]),
    ...members.map((m) => [m.id, `${m.name} (${m.memberCode})`]),
    ...plans.map((p) => [p.id, p.name]),
    ...memberships.map((m) => [m.id, `${m.member.name}, ${m.plan.name}`]),
    ...employees.map((e) => [e.id, `${e.name} (${e.employeeCode})`]),
    ...categories.map((c) => [c.id, c.name]),
    ...expenses.map((e) => [e.id, `${e.category.name}, ${formatINR(e.amount)}`]),
  ])
}
