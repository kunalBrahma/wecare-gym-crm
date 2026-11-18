import type { Metadata } from "next"
import type { Route } from "next"
import Link from "next/link"
import { ChevronRightIcon, IdCardIcon, ShieldCheckIcon, TagsIcon, UserRoundIcon } from "lucide-react"

import { PageHeader } from "@/components/shared/page-header"
import { GymSettingsForm } from "@/components/settings/gym-settings-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { GYM_NAME } from "@/lib/brand"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { can, isAdmin } from "@/lib/permissions"

export const metadata: Metadata = { title: "Settings" }

export default async function SettingsPage() {
  const user = await requireAccess("settings:read")
  const settings = await db.gymSettings.findUnique({ where: { id: 1 } })
  const canEdit = can(user, "settings:update")

  const shortcuts: { href: Route; title: string; description: string; icon: typeof TagsIcon }[] = [
    { href: "/account", title: "Your account", description: "Your details and password", icon: UserRoundIcon },
    ...(can(user, "memberships:read")
      ? [{ href: "/memberships" as Route, title: "Membership plans", description: "Plans, prices and durations", icon: IdCardIcon }]
      : []),
    ...(can(user, "finance:read")
      ? [{ href: "/finance/categories" as Route, title: "Expense categories", description: "Group expenses and set budgets", icon: TagsIcon }]
      : []),
    ...(isAdmin(user)
      ? [{ href: "/admin" as Route, title: "Staff and permissions", description: "Sub admins and what they can do", icon: ShieldCheckIcon }]
      : []),
  ]

  return (
    <>
      <PageHeader title="Settings" description="Gym details and where to manage everything else." />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Gym profile</CardTitle>
            <CardDescription>
              {canEdit ? "Used across the app." : "You can view these details. Ask an admin to change them."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GymSettingsForm
              readOnly={!canEdit}
              defaultValues={{
                name: settings?.name ?? GYM_NAME,
                phone: settings?.phone ?? "",
                email: settings?.email ?? "",
                address: settings?.address ?? "",
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Manage</CardTitle>
            <CardDescription>Currency is Indian rupees (₹) and times are shown in IST.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="-my-1 divide-y">
              {shortcuts.map(({ href, title, description, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} className="flex items-center gap-3 py-3 hover:opacity-80">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{title}</span>
                      <span className="block truncate text-sm text-muted-foreground">{description}</span>
                    </span>
                    <ChevronRightIcon className="size-5 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
