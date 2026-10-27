import type { Metadata } from "next"

import { PageHeader } from "@/components/shared/page-header"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { ChangePasswordForm } from "@/components/settings/change-password-form"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { requireUser } from "@/lib/dal"
import { MODULE_LABELS, MODULES } from "@/lib/permissions"

export const metadata: Metadata = { title: "Your account" }

/** Every signed-in staff member can see their access and change their own password. */
export default async function AccountPage() {
  const user = await requireUser()
  const modules = MODULES.filter((m) => user.role === "ADMIN" || user.permissions.some((p) => p.startsWith(`${m}:`)))

  return (
    <>
      <PageHeader title="Your account" />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <PersonAvatar name={user.name} photoUrl={null} size="lg" />
            <div>
              <p className="text-lg font-semibold">{user.name}</p>
              <p className="text-muted-foreground">{user.email}</p>
            </div>
            <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>
              {user.role === "ADMIN" ? "Admin" : "Sub admin"}
            </Badge>
            <div className="mt-2 w-full border-t pt-4 text-left">
              <p className="mb-2 text-sm text-muted-foreground">
                {user.role === "ADMIN" ? "Full access to every module" : "You can access"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {modules.length === 0 ? (
                  <span className="text-sm">No modules yet. Ask your admin.</span>
                ) : (
                  modules.map((m) => (
                    <Badge key={m} variant="outline">
                      {MODULE_LABELS[m]}
                    </Badge>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>Your name and email can only be changed by an admin.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm />
          </CardContent>
        </Card>
      </div>
    </>
  )
}
