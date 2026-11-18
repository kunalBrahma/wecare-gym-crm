"use server"

import type { z } from "zod"

import { Prisma } from "@/generated/prisma/client"
import { ActionError, createAction } from "@/lib/action"
import { db } from "@/lib/db"
import { dateInputToIST } from "@/lib/format"
import { nextMemberCode } from "@/lib/members"
import { deletePhoto, MAX_PHOTO_BYTES, savePhoto, sniffImage } from "@/lib/uploads"
import { memberIdSchema, memberPhotoSchema, memberSchema, updateMemberSchema } from "@/schemas/member"

type MemberData = Prisma.MemberUncheckedCreateInput

function toData(input: z.output<typeof memberSchema>) {
  return {
    name: input.name,
    phone: input.phone,
    email: input.email ?? null,
    gender: input.gender || null,
    dateOfBirth: input.dateOfBirth ? dateInputToIST(input.dateOfBirth) : null,
    address: input.address ?? null,
    emergencyName: input.emergencyName ?? null,
    emergencyPhone: input.emergencyPhone ?? null,
    joinedAt: dateInputToIST(input.joinedAt),
  } satisfies Omit<MemberData, "memberCode">
}

async function assertPhoneFree(phone: string, exceptId?: string) {
  const existing = await db.member.findUnique({
    where: { phone },
    select: { id: true, name: true, memberCode: true, deletedAt: true },
  })
  if (!existing || existing.id === exceptId) return
  throw new ActionError(
    existing.deletedAt
      ? `This phone belongs to a deleted member (${existing.memberCode}).`
      : `This phone is already used by ${existing.name} (${existing.memberCode}).`,
  )
}

export const createMember = createAction({
  permission: "members:create",
  schema: memberSchema,
  async handler(input) {
    await assertPhoneFree(input.phone)
    const data = toData(input)

    // Two desks adding members at once can race for the same code; retry on the unique clash.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await db.$transaction(async (tx) => {
          const memberCode = await nextMemberCode(tx)
          return tx.member.create({ data: { ...data, memberCode }, select: { id: true, memberCode: true } })
        })
      } catch (error) {
        const codeClash =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002" &&
          JSON.stringify(error.meta ?? {}).includes("memberCode")
        if (!codeClash) throw error
      }
    }
    throw new ActionError("Could not assign a member code. Please try again.")
  },
  log: (input, data) => ({
    action: "member.create",
    entity: "member",
    entityId: data.id,
    meta: { name: input.name, memberCode: data.memberCode },
  }),
  revalidate: ["/members"],
})

export const updateMember = createAction({
  permission: "members:update",
  schema: updateMemberSchema,
  async handler({ id, ...input }) {
    const member = await db.member.findFirst({ where: { id, deletedAt: null }, select: { id: true } })
    if (!member) throw new ActionError("Member not found.")
    await assertPhoneFree(input.phone, id)
    await db.member.update({ where: { id }, data: toData(input) })
  },
  log: (input) => ({ action: "member.update", entity: "member", entityId: input.id, meta: { name: input.name } }),
  revalidate: (input) => ["/members", `/members/${input.id}`],
})

export const deleteMember = createAction({
  permission: "members:delete",
  schema: memberIdSchema,
  async handler({ id }) {
    const result = await db.member.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    })
    if (result.count === 0) throw new ActionError("Member not found.")
  },
  log: (input) => ({ action: "member.delete", entity: "member", entityId: input.id }),
  revalidate: ["/members"],
})

export const updateMemberPhoto = createAction({
  permission: "members:update",
  schema: memberPhotoSchema,
  async handler({ id, photo }) {
    if (photo.size > MAX_PHOTO_BYTES) throw new ActionError("Photo is too large. Use an image under 900 KB.")
    const member = await db.member.findFirst({ where: { id, deletedAt: null }, select: { photo: true } })
    if (!member) throw new ActionError("Member not found.")

    const bytes = new Uint8Array(await photo.arrayBuffer())
    const type = sniffImage(bytes)
    if (!type) throw new ActionError("Upload a JPG, PNG or WebP image.")

    const fileName = await savePhoto("members", id, bytes, type)
    await db.member.update({ where: { id }, data: { photo: fileName } })
    await deletePhoto("members", member.photo)
  },
  log: (input) => ({ action: "member.photo", entity: "member", entityId: input.id }),
  revalidate: (input) => ["/members", `/members/${input.id}`],
})

export const removeMemberPhoto = createAction({
  permission: "members:update",
  schema: memberIdSchema,
  async handler({ id }) {
    const member = await db.member.findFirst({ where: { id, deletedAt: null }, select: { photo: true } })
    if (!member) throw new ActionError("Member not found.")
    await db.member.update({ where: { id }, data: { photo: null } })
    await deletePhoto("members", member.photo)
  },
  log: (input) => ({ action: "member.photo_remove", entity: "member", entityId: input.id }),
  revalidate: (input) => ["/members", `/members/${input.id}`],
})
