import type * as React from "react"
import { differenceInYears } from "date-fns"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { GENDER_LABELS, type Gender } from "@/lib/constants"
import { formatDate } from "@/lib/format"

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  const empty = children === null || children === undefined || children === ""
  return (
    <div className="grid gap-0.5 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{empty ? <span className="text-muted-foreground">Not added</span> : children}</dd>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="-my-3 divide-y">{children}</dl>
      </CardContent>
    </Card>
  )
}

export function MemberDetails({
  member,
  now,
}: {
  member: {
    phone: string
    email: string | null
    address: string | null
    gender: string | null
    dateOfBirth: Date | null
    joinedAt: Date
    emergencyName: string | null
    emergencyPhone: string | null
  }
  now: Date
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Section title="Contact">
        <Row label="Mobile">
          <a href={`tel:+91${member.phone}`} className="-my-2.5 inline-block py-2.5 hover:underline" data-numeric>
            +91 {member.phone}
          </a>
        </Row>
        <Row label="Email">
          {member.email && (
            <a href={`mailto:${member.email}`} className="-my-2.5 inline-block py-2.5 hover:underline">
              {member.email}
            </a>
          )}
        </Row>
        <Row label="Address">{member.address && <span className="whitespace-pre-line">{member.address}</span>}</Row>
      </Section>
      <Section title="Personal">
        <Row label="Gender">{member.gender ? GENDER_LABELS[member.gender as Gender] : null}</Row>
        <Row label="Date of birth">
          {member.dateOfBirth &&
            `${formatDate(member.dateOfBirth)} (${differenceInYears(now, member.dateOfBirth)} yrs)`}
        </Row>
        <Row label="Joined">{formatDate(member.joinedAt)}</Row>
      </Section>
      <Section title="Emergency contact">
        <Row label="Name">{member.emergencyName}</Row>
        <Row label="Mobile">
          {member.emergencyPhone && (
            <a href={`tel:+91${member.emergencyPhone}`} className="-my-2.5 inline-block py-2.5 hover:underline" data-numeric>
              +91 {member.emergencyPhone}
            </a>
          )}
        </Row>
      </Section>
    </div>
  )
}
