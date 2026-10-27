import type { Metadata } from "next"
import type * as React from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon, PencilIcon, RefreshCwIcon, IdCardIcon } from "lucide-react"

import { AssignMembershipDialog } from "@/components/members/assign-membership-dialog"
import { DeleteMemberButton } from "@/components/members/delete-member-button"
import { AttendanceHistory, MembershipHistory, PaymentHistory } from "@/components/members/member-history"
import { MemberStatusBadge } from "@/components/members/member-status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { GENDER_LABELS, type Gender } from "@/lib/constants"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { formatDate, formatINR, lastValidDay, toDateInput } from "@/lib/format"
import { syncMemberStatuses } from "@/lib/members"
import { can } from "@/lib/permissions"

export const metadata: Metadata = { title: "Member" }

const HISTORY_LIMIT = 20

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd>{value === null || value === undefined || value === "" ? <span className="text-muted-foreground">—</span> : value}</dd>
    </div>
  )
}

export default async function MemberProfilePage(props: PageProps<"/members/[id]">) {
  const user = await requireAccess("members:read")
  const { id } = await props.params
  await syncMemberStatuses(id)

  const member = await db.member.findFirst({ where: { id, deletedAt: null } })
  if (!member) notFound()

  const now = new Date()
  const [memberships, payments, visits, paymentTotal, plans] = await Promise.all([
    db.memberMembership.findMany({
      where: { memberId: id },
      orderBy: { startDate: "desc" },
      take: HISTORY_LIMIT,
      select: { id: true, startDate: true, endDate: true, price: true, plan: { select: { name: true } } },
    }),
    db.payment.findMany({
      where: { memberId: id },
      orderBy: { paidAt: "desc" },
      take: HISTORY_LIMIT,
      select: {
        id: true,
        amount: true,
        method: true,
        paidAt: true,
        note: true,
        membership: { select: { plan: { select: { name: true } } } },
      },
    }),
    db.memberAttendance.findMany({
      where: { memberId: id },
      orderBy: { checkIn: "desc" },
      take: HISTORY_LIMIT,
      select: { id: true, checkIn: true, checkOut: true },
    }),
    db.payment.aggregate({ where: { memberId: id }, _sum: { amount: true } }),
    can(user, "memberships:create")
      ? db.membershipPlan.findMany({
          where: { isActive: true },
          orderBy: { durationDays: "asc" },
          select: { id: true, name: true, durationDays: true, price: true },
        })
      : Promise.resolve([]),
  ])

  const current = memberships.find((m) => m.startDate <= now && m.endDate > now)
  const latest = memberships[0]
  const renewal = Boolean(latest && latest.endDate > now)
  const defaultStart = toDateInput(renewal && latest ? latest.endDate : now)

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-2">
          <Link href="/members">
            <ArrowLeftIcon />
            All members
          </Link>
        </Button>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-semibold">{member.name}</h2>
              <MemberStatusBadge status={member.status} />
            </div>
            <p className="text-muted-foreground" data-numeric>
              <span className="font-mono">{member.memberCode}</span> · {member.phone}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {can(user, "memberships:create") && plans.length > 0 && (
              <AssignMembershipDialog
                memberId={member.id}
                memberName={member.name}
                plans={plans}
                defaultStart={defaultStart}
                renewal={renewal}
                trigger={
                  <Button>
                    {renewal ? <RefreshCwIcon /> : <IdCardIcon />}
                    {renewal ? "Renew" : "Assign plan"}
                  </Button>
                }
              />
            )}
            {can(user, "members:update") && (
              <Button variant="outline" asChild>
                <Link href={`/members/${member.id}/edit`}>
                  <PencilIcon />
                  Edit
                </Link>
              </Button>
            )}
            {can(user, "members:delete") && <DeleteMemberButton memberId={member.id} memberName={member.name} />}
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview" className="gap-4">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-fit">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="memberships">Memberships</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
          <Card>
            <CardHeader>
              <CardTitle>Membership</CardTitle>
              <CardDescription>
                {current
                  ? `Valid till ${formatDate(lastValidDay(current.endDate))}`
                  : latest && latest.startDate > now
                    ? `Starts ${formatDate(latest.startDate)}`
                    : latest
                      ? `Ended ${formatDate(lastValidDay(latest.endDate))}`
                      : "No membership yet"}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <Detail label="Current plan" value={current?.plan.name} />
              <Detail
                label="Days left"
                value={current ? Math.ceil((current.endDate.getTime() - now.getTime()) / 86_400_000) : null}
              />
              <Detail label="Total paid" value={formatINR(paymentTotal._sum.amount ?? 0)} />
              <Detail label="Visits (recent)" value={visits.length} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Detail label="Email" value={member.email} />
                <Detail label="Gender" value={member.gender ? GENDER_LABELS[member.gender as Gender] : null} />
                <Detail label="Date of birth" value={member.dateOfBirth ? formatDate(member.dateOfBirth) : null} />
                <Detail label="Joined" value={formatDate(member.joinedAt)} />
                <Detail label="Address" value={member.address} />
                <Detail
                  label="Emergency contact"
                  value={
                    member.emergencyName || member.emergencyPhone
                      ? [member.emergencyName, member.emergencyPhone].filter(Boolean).join(" · ")
                      : null
                  }
                />
              </dl>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="memberships">
          <MembershipHistory
            now={now}
            items={memberships.map((m) => ({ ...m, planName: m.plan.name }))}
          />
        </TabsContent>

        <TabsContent value="attendance">
          <AttendanceHistory items={visits} />
        </TabsContent>

        <TabsContent value="payments">
          <PaymentHistory
            items={payments.map((p) => ({ ...p, planName: p.membership?.plan.name ?? null }))}
          />
        </TabsContent>
      </Tabs>
    </>
  )
}
