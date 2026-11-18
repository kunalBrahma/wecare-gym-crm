import type { Route } from "next"
import {
  BanknoteIcon,
  CalendarCheckIcon,
  IdCardIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserCogIcon,
  UsersIcon,
} from "lucide-react"

import type { RouteRequirement } from "@/lib/permissions"

export type NavItem = {
  title: string
  url: Route
  icon: LucideIcon
  requires: RouteRequirement | null
}

export const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard", url: "/", icon: LayoutDashboardIcon, requires: null },
  { title: "Members", url: "/members", icon: UsersIcon, requires: "members:read" },
  { title: "Employees", url: "/employees", icon: UserCogIcon, requires: "employees:read" },
  { title: "Attendance", url: "/attendance", icon: CalendarCheckIcon, requires: "attendance:read" },
  { title: "Memberships", url: "/memberships", icon: IdCardIcon, requires: "memberships:read" },
  { title: "Finance", url: "/finance", icon: BanknoteIcon, requires: "finance:read" },
  { title: "Admin", url: "/admin", icon: ShieldCheckIcon, requires: "ADMIN_ONLY" },
  { title: "Settings", url: "/settings", icon: SettingsIcon, requires: "settings:read" },
]

export function titleForPath(pathname: string): string {
  if (pathname === "/account") return "Your account"
  const match = NAV_ITEMS.filter(
    (item) => pathname === item.url || (item.url !== "/" && pathname.startsWith(`${item.url}/`)),
  ).at(-1)
  return match?.title ?? "Dashboard"
}
