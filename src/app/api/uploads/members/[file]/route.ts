import type { NextRequest } from "next/server"

import { getCurrentUser } from "@/lib/dal"
import { can } from "@/lib/permissions"
import { readMemberPhoto } from "@/lib/uploads"

// Member photos are personal data: served only to signed-in staff who can view members.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/uploads/members/[file]">) {
  const user = await getCurrentUser()
  if (!user || !can(user, "members:read")) return new Response("Not found", { status: 404 })

  const { file } = await ctx.params
  const photo = await readMemberPhoto(file)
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
