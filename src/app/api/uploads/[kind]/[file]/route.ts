import type { NextRequest } from "next/server"

import { getCurrentUser } from "@/lib/dal"
import { can, type PermissionKey } from "@/lib/permissions"
import { isUploadKind, readPhoto, type UploadKind } from "@/lib/uploads"

const READ_PERMISSION: Record<UploadKind, PermissionKey> = {
  members: "members:read",
  employees: "employees:read",
}

// Photos are personal data: served only to signed-in staff who can view that module.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/uploads/[kind]/[file]">) {
  const { kind, file } = await ctx.params
  if (!isUploadKind(kind)) return new Response("Not found", { status: 404 })

  const user = await getCurrentUser()
  if (!user || !can(user, READ_PERMISSION[kind])) return new Response("Not found", { status: 404 })

  const photo = await readPhoto(kind, file)
  if (!photo) return new Response("Not found", { status: 404 })

  return new Response(new Uint8Array(photo.bytes), {
    headers: {
      "Content-Type": photo.mime,
      // File names are random and never reused, so the browser can keep them.
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
