"use server"

import bcrypt from "bcryptjs"

import { ActionError, createAction } from "@/lib/action"
import { db } from "@/lib/db"
import { changePasswordSchema, gymSettingsSchema } from "@/schemas/settings"

export const updateGymSettings = createAction({
  permission: "settings:update",
  schema: gymSettingsSchema,
  async handler(input) {
    const data = {
      name: input.name,
      phone: input.phone ?? null,
      email: input.email ?? null,
      address: input.address ?? null,
    }
    await db.gymSettings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data })
  },
  log: (input) => ({ action: "settings.update", entity: "settings", meta: { name: input.name } }),
  // The gym name shows in the sidebar on every page.
  revalidate: ["/", "/settings"],
})

/** Any signed-in staff member can change their own password after confirming the current one. */
export const changeOwnPassword = createAction({
  permission: "SIGNED_IN",
  schema: changePasswordSchema,
  async handler({ currentPassword, newPassword }, { user }) {
    const record = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } })
    if (!record || !(await bcrypt.compare(currentPassword, record.passwordHash))) {
      throw new ActionError("Your current password is not correct.")
    }
    await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(newPassword, 12) } })
  },
  log: () => ({ action: "user.password_change", entity: "user" }),
})
