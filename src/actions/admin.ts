"use server"

import bcrypt from "bcryptjs"

import { ActionError, createAction } from "@/lib/action"
import { db } from "@/lib/db"
import {
  createSubAdminSchema,
  resetPasswordSchema,
  setUserActiveSchema,
  updatePermissionsSchema,
  updateUserDetailsSchema,
} from "@/schemas/user"

async function assertEmailFree(email: string, exceptId?: string) {
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } })
  if (existing && existing.id !== exceptId) throw new ActionError("That email is already in use.")
}

async function getTarget(id: string) {
  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, role: true, isActive: true, email: true },
  })
  if (!user) throw new ActionError("User not found.")
  return user
}

export const createSubAdmin = createAction({
  permission: "ADMIN_ONLY",
  schema: createSubAdminSchema,
  async handler(input, { user }) {
    await assertEmailFree(input.email)
    const created = await db.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, 12),
        role: "SUB_ADMIN",
        permissions: input.permissions,
        createdById: user.id,
      },
      select: { id: true },
    })
    return created
  },
  log: (input, data) => ({
    action: "user.create",
    entity: "user",
    entityId: data.id,
    meta: { email: input.email, permissions: input.permissions },
  }),
  revalidate: ["/admin"],
})

export const updateUserDetails = createAction({
  permission: "ADMIN_ONLY",
  schema: updateUserDetailsSchema,
  async handler(input) {
    await getTarget(input.id)
    await assertEmailFree(input.email, input.id)
    await db.user.update({ where: { id: input.id }, data: { name: input.name, email: input.email } })
  },
  log: (input) => ({ action: "user.update", entity: "user", entityId: input.id, meta: { name: input.name, email: input.email } }),
  revalidate: (input) => ["/admin", `/admin/${input.id}`],
})

export const updatePermissions = createAction({
  permission: "ADMIN_ONLY",
  schema: updatePermissionsSchema,
  async handler(input, { user }) {
    if (input.id === user.id) throw new ActionError("You cannot change your own permissions.")
    const target = await getTarget(input.id)
    if (target.role === "ADMIN") throw new ActionError("Admins already have full access.")
    const before = await db.user.findUnique({ where: { id: input.id }, select: { permissions: true } })
    await db.user.update({ where: { id: input.id }, data: { permissions: input.permissions } })
    return { before: before?.permissions ?? [] }
  },
  log: (input, data) => ({
    action: "user.permissions",
    entity: "user",
    entityId: input.id,
    meta: { before: data.before, after: input.permissions },
  }),
  revalidate: (input) => ["/admin", `/admin/${input.id}`],
})

export const setUserActive = createAction({
  permission: "ADMIN_ONLY",
  schema: setUserActiveSchema,
  async handler(input, { user }) {
    if (input.id === user.id && !input.isActive) throw new ActionError("You cannot deactivate yourself.")
    const target = await getTarget(input.id)

    if (target.role === "ADMIN" && target.isActive && !input.isActive) {
      const activeAdmins = await db.user.count({ where: { role: "ADMIN", isActive: true } })
      if (activeAdmins <= 1) throw new ActionError("The last active admin cannot be deactivated.")
    }

    await db.user.update({ where: { id: input.id }, data: { isActive: input.isActive } })
  },
  log: (input) => ({
    action: input.isActive ? "user.activate" : "user.deactivate",
    entity: "user",
    entityId: input.id,
  }),
  revalidate: (input) => ["/admin", `/admin/${input.id}`],
})

export const resetUserPassword = createAction({
  permission: "ADMIN_ONLY",
  schema: resetPasswordSchema,
  async handler(input) {
    await getTarget(input.id)
    await db.user.update({
      where: { id: input.id },
      data: { passwordHash: await bcrypt.hash(input.password, 12) },
    })
  },
  log: (input) => ({ action: "user.password_reset", entity: "user", entityId: input.id }),
  revalidate: (input) => [`/admin/${input.id}`],
})
