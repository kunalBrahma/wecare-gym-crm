import NextAuth from "next-auth"
import { NextResponse } from "next/server"

import { authConfig } from "@/lib/auth.config"
import { meetsRequirement, routeRequirement } from "@/lib/permissions"

const { auth } = NextAuth(authConfig)

// Optimistic checks only: reads the session JWT, never the database.
// Pages and server actions re-check against the database.
export default auth((req) => {
  const { pathname, search } = req.nextUrl

  if (pathname === "/login") return NextResponse.next()

  const user = req.auth?.user
  if (!user) {
    const url = new URL("/login", req.nextUrl)
    url.searchParams.set("callbackUrl", `${pathname}${search}`)
    return NextResponse.redirect(url)
  }

  const requirement = routeRequirement(pathname)
  if (requirement && !meetsRequirement(user, requirement)) {
    return NextResponse.redirect(new URL("/", req.nextUrl))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.[\\w]+$).*)"],
}
