import type * as React from "react"

import { MemberActionsMenu } from "@/components/members/member-actions-menu"
import { MemberPhotoEditor } from "@/components/members/member-photo-editor"
import { MemberStatusBadge } from "@/components/members/member-status-badge"
import { ContactButtons, formatMobile } from "@/components/shared/contact-buttons"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import type { MemberStatus } from "@/generated/prisma/enums"
import { formatDate } from "@/lib/format"

export function ProfileCard({
  member,
  photoUrl,
  primaryAction,
  canEdit,
  canDelete,
}: {
  member: {
    id: string
    name: string
    memberCode: string
    phone: string
    email: string | null
    status: MemberStatus
    joinedAt: Date
  }
  photoUrl: string | null
  primaryAction: React.ReactNode
  canEdit: boolean
  canDelete: boolean
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-4 text-center">
          <MemberPhotoEditor memberId={member.id} name={member.name} photoUrl={photoUrl} canEdit={canEdit} />
          <div className="flex flex-col items-center gap-2">
            <h2 className="text-2xl font-semibold">{member.name}</h2>
            <MemberStatusBadge status={member.status} />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border text-center">
          <div className="bg-card px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">Member code</dt>
            <dd className="font-mono text-sm font-medium">{member.memberCode}</dd>
          </div>
          <div className="bg-card px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">Member since</dt>
            <dd className="text-sm font-medium">{formatDate(member.joinedAt, "MMM yyyy")}</dd>
          </div>
          <div className="col-span-2 bg-card px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">Mobile</dt>
            <dd className="text-base font-medium" data-numeric>
              {formatMobile(member.phone)}
            </dd>
          </div>
        </dl>

        <ContactButtons phone={member.phone} email={member.email} />

        {(primaryAction || canEdit || canDelete) && (
          <>
            <Separator />
            <div className="flex flex-col gap-2">
              {primaryAction}
              {(canEdit || canDelete) && (
                <div className="flex gap-2">
                  <MemberActionsMenu
                    memberId={member.id}
                    memberName={member.name}
                    canEdit={canEdit}
                    canDelete={canDelete}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
