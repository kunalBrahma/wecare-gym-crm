import "server-only"
import { revalidatePath } from "next/cache"
import type { z } from "zod"

import { Prisma } from "@/generated/prisma/client"
import { db } from "@/lib/db"
import { getCurrentUser, type CurrentUser } from "@/lib/dal"
import { meetsRequirement, type RouteRequirement } from "@/lib/permissions"
import type { ActionResult } from "@/lib/action-result"

/** Throw inside a handler to return an expected error to the client. */
export class ActionError extends Error {}

type LogEntry = {
  action: string
  entity: string
  entityId?: string | null
  meta?: Prisma.InputJsonValue
}

type ActionConfig<S extends z.ZodType, T> = {
  /** `"SIGNED_IN"` is only for actions on the caller's own account (e.g. changing their password). */
  permission: RouteRequirement | "SIGNED_IN"
  schema: S
  handler: (input: z.output<S>, ctx: { user: CurrentUser }) => Promise<T>
  log?: (input: z.output<S>, data: T) => LogEntry | null
  revalidate?: string[] | ((input: z.output<S>, data: T) => string[])
}

/**
 * Wraps a server action in the standard pipeline from CLAUDE.md:
 * session -> permission -> validate -> run -> activity log -> revalidatePath.
 */
export function createAction<S extends z.ZodType, T>(config: ActionConfig<S, T>) {
  return async (input: z.input<S>): Promise<ActionResult<T>> => {
    const user = await getCurrentUser()
    if (!user) return { success: false, error: "Your session has expired. Sign in again." }

    if (config.permission !== "SIGNED_IN" && !meetsRequirement(user, config.permission)) {
      return { success: false, error: "You do not have permission to do this." }
    }

    const parsed = config.schema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid input",
        fieldErrors: fieldErrorsFrom(parsed.error),
      }
    }

    let data: T
    try {
      data = await config.handler(parsed.data, { user })
    } catch (error) {
      return { success: false, error: errorMessage(error) }
    }

    const entry = config.log?.(parsed.data, data)
    if (entry) {
      await db.activityLog
        .create({ data: { userId: user.id, ...entry } })
        .catch((error: unknown) => console.error("activity log write failed", error))
    }

    const paths =
      typeof config.revalidate === "function"
        ? config.revalidate(parsed.data, data)
        : (config.revalidate ?? [])
    for (const path of paths) revalidatePath(path)

    return { success: true, data }
  }
}

function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {}
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_"
    ;(result[key] ??= []).push(issue.message)
  }
  return result
}

function errorMessage(error: unknown): string {
  if (error instanceof ActionError) return error.message
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const target = (error.meta?.target as string[] | string | undefined) ?? "value"
      return `That ${Array.isArray(target) ? target.join(", ") : target} is already in use.`
    }
    if (error.code === "P2025") return "The record no longer exists."
  }
  console.error("server action failed", error)
  return "Something went wrong. Please try again."
}
