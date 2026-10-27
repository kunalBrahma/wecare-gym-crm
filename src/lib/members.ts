import "server-only"

import type { Prisma } from "@/generated/prisma/client"
import { db } from "@/lib/db"

const CODE_PREFIX = "WG-"

/** Next member code (WG-0001, WG-0002, ...) based on the newest member. */
export async function nextMemberCode(tx: Prisma.TransactionClient): Promise<string> {
  const latest = await tx.member.findFirst({
    orderBy: { createdAt: "desc" },
    select: { memberCode: true },
  })
  const last = latest ? Number(latest.memberCode.replace(CODE_PREFIX, "")) : 0
  return `${CODE_PREFIX}${String((Number.isFinite(last) ? last : 0) + 1).padStart(4, "0")}`
}

/** Membership covering `at` (startDate <= at < endDate). */
export function currentMembershipWhere(at = new Date()): Prisma.MemberMembershipWhereInput {
  return { startDate: { lte: at }, endDate: { gt: at } }
}

/**
 * Brings member status in line with memberships: ACTIVE while a membership
 * covers today, EXPIRED once none does. FROZEN is set by hand and left alone.
 * Cheap enough to call on every members, attendance and dashboard load,
 * so no cron job is needed.
 */
export async function syncMemberStatuses(memberId?: string): Promise<void> {
  const now = new Date()
  const scope: Prisma.MemberWhereInput = { deletedAt: null, ...(memberId && { id: memberId }) }

  await db.$transaction([
    db.member.updateMany({
      where: { ...scope, status: "ACTIVE", memberships: { none: currentMembershipWhere(now) } },
      data: { status: "EXPIRED" },
    }),
    db.member.updateMany({
      where: {
        ...scope,
        status: { in: ["EXPIRED", "INACTIVE"] },
        memberships: { some: currentMembershipWhere(now) },
      },
      data: { status: "ACTIVE" },
    }),
  ])
}
