import NextAuth from "next-auth"
import { NextResponse } from "next/server"

import { authConfig } from "@/lib/auth.config"
import { routeRequirement } from "@/lib/permissions"

const { auth } = NextAuth(authConfig)

// Optimistic checks only: reads the session JWT, never the database.
// Module permissions are checked by each module's layout against fresh DB
// data, because JWT permissions go stale when an admin edits them. Roles
// never change, so the admin-only check is safe to make here.
export default auth((req) => {
  const { pathname, search } = req.nextUrl

  if (pathname === "/login") return NextResponse.next()

  const user = req.auth?.user
  if (!user) {
    const url = new URL("/login", req.nextUrl)
    url.searchParams.set("callbackUrl", `${pathname}${search}`)
    return NextResponse.redirect(url)
  }

  if (routeRequirement(pathname) === "ADMIN_ONLY" && user.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", req.nextUrl))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.[\\w]+$).*)"],
}
