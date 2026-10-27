import type * as React from "react"
import { MailIcon, PhoneIcon } from "lucide-react"
import { FaWhatsapp } from "react-icons/fa"

import { MemberActionsMenu } from "@/components/members/member-actions-menu"
import { MemberPhotoEditor } from "@/components/members/member-photo-editor"
import { MemberStatusBadge } from "@/components/members/member-status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import type { MemberStatus } from "@/generated/prisma/enums"
import { formatDate } from "@/lib/format"

function ContactButton({
  href,
  label,
  icon,
  external,
}: {
  href: string | null
  label: string
  icon: React.ReactNode
  external?: boolean
}) {
  // Explicit heights at every breakpoint: the base button sets md:h-8.
  const className = "h-16 flex-1 flex-col gap-1.5 px-2 md:h-16 [&_svg:not([class*='size-'])]:size-5"
  const content = (
    <>
      {icon}
      <span className="text-xs font-medium">{label}</span>
    </>
  )
  if (!href) {
    return (
      <Button variant="outline" className={className} disabled aria-label={`${label} (not added)`}>
        {content}
      </Button>
    )
  }
  return (
    <Button variant="outline" className={className} asChild>
      <a href={href} {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
        {content}
      </a>
    </Button>
  )
}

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
              +91 {member.phone.slice(0, 5)} {member.phone.slice(5)}
            </dd>
          </div>
        </dl>

        <div className="grid grid-cols-3 gap-2">
          <ContactButton href={`tel:+91${member.phone}`} label="Call" icon={<PhoneIcon />} />
          <ContactButton
            href={`https://wa.me/91${member.phone}`}
            label="WhatsApp"
            icon={<FaWhatsapp aria-hidden />}
            external
          />
          <ContactButton href={member.email ? `mailto:${member.email}` : null} label="Email" icon={<MailIcon />} />
        </div>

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
