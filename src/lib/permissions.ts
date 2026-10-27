import type { Role } from "@/generated/prisma/enums"

export const MODULES = [
  "members",
  "memberships",
  "employees",
  "attendance",
  "finance",
  "reports",
  "settings",
] as const
export type Module = (typeof MODULES)[number]

export const ACTIONS = ["read", "create", "update", "delete"] as const
export type Action = (typeof ACTIONS)[number]

export type PermissionKey = `${Module}:${Action}`

export const MODULE_LABELS: Record<Module, string> = {
  members: "Members",
  memberships: "Memberships",
  employees: "Employees",
  attendance: "Attendance",
  finance: "Finance",
  reports: "Reports",
  settings: "Settings",
}

/** Which actions can be granted per module (matches the matrix in plan.md). */
export const MODULE_ACTIONS: Record<Module, readonly Action[]> = {
  members: ACTIONS,
  memberships: ACTIONS,
  employees: ACTIONS,
  attendance: ACTIONS,
  finance: ACTIONS,
  reports: ["read"],
  settings: ["read", "update"],
}

export const ALL_PERMISSIONS: PermissionKey[] = MODULES.flatMap((module) =>
  MODULE_ACTIONS[module].map((action) => `${module}:${action}` as const),
)

export function isPermissionKey(value: string): value is PermissionKey {
  return (ALL_PERMISSIONS as string[]).includes(value)
}

export type PermissionSubject = {
  role: Role
  permissions: readonly string[]
}

export function isAdmin(user: PermissionSubject | null | undefined): boolean {
  return user?.role === "ADMIN"
}

export function can(
  user: PermissionSubject | null | undefined,
  permission: PermissionKey,
): boolean {
  if (!user) return false
  if (user.role === "ADMIN") return true
  return user.permissions.includes(permission)
}

export type PermissionPreset = {
  id: "front-desk" | "accountant" | "manager"
  label: string
  description: string
  permissions: PermissionKey[]
}

export const PERMISSION_PRESETS: PermissionPreset[] = [
  {
    id: "front-desk",
    label: "Front Desk",
    description: "Members, check-ins and membership sales",
    permissions: [
      "members:read",
      "members:create",
      "members:update",
      "memberships:read",
      "memberships:create",
      "attendance:read",
      "attendance:create",
    ],
  },
  {
    id: "accountant",
    label: "Accountant",
    description: "Finance, payments and reports",
    permissions: [
      "finance:read",
      "finance:create",
      "finance:update",
      "finance:delete",
      "reports:read",
      "members:read",
      "memberships:read",
      "employees:read",
    ],
  },
  {
    id: "manager",
    label: "Manager",
    description: "Everything except settings changes",
    permissions: ALL_PERMISSIONS.filter((key) => key !== "settings:update"),
  },
]

export type RouteRequirement = PermissionKey | "ADMIN_ONLY"

const ROUTE_REQUIREMENTS: { prefix: string; requires: RouteRequirement }[] = [
  { prefix: "/members", requires: "members:read" },
  { prefix: "/memberships", requires: "memberships:read" },
  { prefix: "/employees", requires: "employees:read" },
  { prefix: "/attendance", requires: "attendance:read" },
  { prefix: "/finance", requires: "finance:read" },
  { prefix: "/settings", requires: "settings:read" },
  { prefix: "/admin", requires: "ADMIN_ONLY" },
]

export function routeRequirement(pathname: string): RouteRequirement | null {
  const match = ROUTE_REQUIREMENTS.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
  return match?.requires ?? null
}

export function meetsRequirement(
  user: PermissionSubject | null | undefined,
  requirement: RouteRequirement,
): boolean {
  return requirement === "ADMIN_ONLY" ? isAdmin(user) : can(user, requirement)
}
