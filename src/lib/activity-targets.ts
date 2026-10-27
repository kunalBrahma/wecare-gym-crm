import "server-only"

import { db } from "@/lib/db"

/** Display names for the records activity rows point at, keyed by entity id. */
export async function activityTargetNames(
  items: { entity: string; entityId: string | null }[],
): Promise<Record<string, string>> {
  const userIds = [...new Set(items.filter((i) => i.entity === "user" && i.entityId).map((i) => i.entityId!))]
  if (userIds.length === 0) return {}
  const users = await db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } })
  return Object.fromEntries(users.map((u) => [u.id, u.name]))
}
