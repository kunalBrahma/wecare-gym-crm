import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"

import { ActivityList } from "@/components/admin/activity-list"
import { PermissionsEditor } from "@/components/admin/permissions-editor"
import { ResetPasswordDialog } from "@/components/admin/reset-password-dialog"
import { UserDetailsForm } from "@/components/admin/user-details-form"
import { UserStatusButton } from "@/components/admin/user-status-button"
import { PageHeader } from "@/components/shared/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { requireAccess } from "@/lib/dal"
import { activityTargetNames } from "@/lib/activity-targets"
import { db } from "@/lib/db"
import { formatDateTime } from "@/lib/format"
import { isPermissionKey } from "@/lib/permissions"

export const metadata: Metadata = { title: "Manage staff account" }

export default async function ManageUserPage(props: PageProps<"/admin/[id]">) {
  const currentUser = await requireAccess("ADMIN_ONLY")
  const { id } = await props.params

  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      permissions: true,
      lastLoginAt: true,
      createdAt: true,
      createdBy: { select: { name: true } },
    },
  })
  if (!user) notFound()

  const [activity, activeAdmins] = await Promise.all([
    db.activityLog.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, action: true, entity: true, entityId: true, createdAt: true, user: { select: { name: true } } },
    }),
    db.user.count({ where: { role: "ADMIN", isActive: true } }),
  ])

  const targetNames = await activityTargetNames(activity)
  const isSelf = user.id === currentUser.id
  const deactivateBlocked = isSelf
    ? "You cannot deactivate yourself."
    : user.role === "ADMIN" && user.isActive && activeAdmins <= 1
      ? "The last active admin cannot be deactivated."
      : undefined

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-2">
          <Link href="/admin">
            <ArrowLeftIcon />
            All staff
          </Link>
        </Button>
        <PageHeader title={user.name} description={user.email}>
          <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>
            {user.role === "ADMIN" ? "Admin" : "Sub admin"}
          </Badge>
          <Badge variant={user.isActive ? "outline" : "destructive"}>{user.isActive ? "Active" : "Inactive"}</Badge>
        </PageHeader>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent>
              <UserDetailsForm user={{ id: user.id, name: user.name, email: user.email }} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Access</CardTitle>
              <CardDescription>
                Created {formatDateTime(user.createdAt)}
                {user.createdBy && ` by ${user.createdBy.name}`}.{" "}
                {user.lastLoginAt ? `Last sign-in ${formatDateTime(user.lastLoginAt)}.` : "Never signed in."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <ResetPasswordDialog userId={user.id} userName={user.name} />
              <UserStatusButton
                userId={user.id}
                userName={user.name}
                isActive={user.isActive}
                disabledReason={deactivateBlocked}
              />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Permissions</CardTitle>
            <CardDescription>
              {user.role === "ADMIN"
                ? "Admins have full access to every module. This cannot be changed."
                : isSelf
                  ? "You cannot change your own permissions."
                  : "Changes apply on their next page load."}
            </CardDescription>
          </CardHeader>
          {user.role === "SUB_ADMIN" && !isSelf && (
            <CardContent>
              <PermissionsEditor userId={user.id} initial={user.permissions.filter(isPermissionKey)} />
            </CardContent>
          )}
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold">Recent activity</h3>
        {activity.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <ActivityList items={activity} showUser={false} targetNames={targetNames} />
        )}
      </section>
    </>
  )
}
