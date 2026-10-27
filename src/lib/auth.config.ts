import type { NextAuthConfig } from "next-auth"

import type { Role } from "@/generated/prisma/enums"

/**
 * Edge-safe Auth.js config with no database access. Shared by `proxy.ts`
 * (optimistic checks) and the full config in `lib/auth.ts`.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id ?? ""
        token.role = user.role
        token.permissions = user.permissions
      }
      return token
    },
    session({ session, token }) {
      session.user.id = token.id
      session.user.role = token.role
      session.user.permissions = token.permissions
      return session
    },
  },
} satisfies NextAuthConfig

declare module "next-auth" {
  interface User {
    role: Role
    permissions: string[]
  }
  interface Session {
    user: {
      id: string
      name: string
      email: string
      role: Role
      permissions: string[]
    }
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id: string
    role: Role
    permissions: string[]
  }
}
