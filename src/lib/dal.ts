import "server-only"
import { redirect } from "next/navigation"
import { cache } from "react"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { meetsRequirement, type RouteRequirement } from "@/lib/permissions"

export type CurrentUser = {
  id: string
  name: string
  email: string
  role: "ADMIN" | "SUB_ADMIN"
  permissions: string[]
}

/**
 * The signed-in user, reloaded from the database once per request so that
 * deactivation and permission changes apply immediately, even while the
 * session JWT still carries old values.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth()
  const id = session?.user?.id
  if (!id) return null

  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, permissions: true, isActive: true },
  })
  if (!user || !user.isActive) return null

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    permissions: user.permissions,
  }
})

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (!user) redirect("/login?error=session")
  return user
}

/** Page-level guard. Server actions use `createAction` instead. */
export async function requireAccess(requirement: RouteRequirement): Promise<CurrentUser> {
  const user = await requireUser()
  if (!meetsRequirement(user, requirement)) redirect("/")
  return user
}
