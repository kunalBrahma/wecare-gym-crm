"use server"

import { AuthError } from "next-auth"

import type { ActionResult } from "@/lib/action-result"
import { signIn, signOut } from "@/lib/auth"
import { loginSchema, type LoginInput } from "@/schemas/auth"

function safeCallbackUrl(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/"
  return value
}

export async function login(input: LoginInput, callbackUrl?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  try {
    await signIn("credentials", { ...parsed.data, redirectTo: safeCallbackUrl(callbackUrl) })
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: "Invalid email or password." }
    }
    throw error
  }
  return { success: true, data: undefined }
}

export async function logout(): Promise<void> {
  await signOut({ redirectTo: "/login" })
}
