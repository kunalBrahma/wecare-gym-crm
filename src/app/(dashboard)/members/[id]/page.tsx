import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon, IdCardIcon, RefreshCwIcon } from "lucide-react"

import { AttendanceCalendar } from "@/components/attendance/attendance-calendar"
import { AssignMembershipDialog } from "@/components/members/assign-membership-dialog"
import { AttendanceHistory, MembershipHistory, PaymentHistory } from "@/components/members/member-history"
import { MemberDetails } from "@/components/members/profile/member-details"
import { StatTiles } from "@/components/shared/stat-tiles"
import { MembershipStatusCard } from "@/components/members/profile/membership-status-card"
import { ProfileCard } from "@/components/members/profile/profile-card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { monthFromParam, todayInput, todayValue } from "@/lib/attendance"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { addDays, formatDay, formatINR, tenure, toDateInput } from "@/lib/format"
import { syncMemberStatuses } from "@/lib/members"
import { param } from "@/lib/pagination"
import { can } from "@/lib/permissions"
import { photoUrl } from "@/lib/uploads"

export async function generateMetadata(props: PageProps<"/members/[id]">): Promise<Metadata> {
  const { id } = await props.params
  const member = await db.member.findFirst({ where: { id, deletedAt: null }, select: { name: true } })
  return { title: member?.name ?? "Member" }
}

const HISTORY_LIMIT = 20

export default async function MemberProfilePage(props: PageProps<"/members/[id]">) {
  const user = await requireAccess("members:read")
  const { id } = await props.params
  await syncMemberStatuses(id)

  const member = await db.member.findFirst({ where: { id, deletedAt: null } })
  if (!member) notFound()

  const now = new Date()
  const canAssign = can(user, "memberships:create")
  const searchParams = await props.searchParams
  const calendarMonth = monthFromParam(param(searchParams, "month"))
  const tab = param(searchParams, "tab")
  const [memberships, payments, visits, totals, plans, monthVisits] = await Promise.all([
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
      orderBy: { date: "desc" },
      take: HISTORY_LIMIT,
      select: { id: true, date: true, markedAt: true },
    }),
    Promise.all([
      db.payment.aggregate({ where: { memberId: id }, _sum: { amount: true }, _count: true }),
      db.memberMembership.count({ where: { memberId: id } }),
      db.memberAttendance.count({ where: { memberId: id } }),
      db.memberAttendance.count({ where: { memberId: id, date: { gt: addDays(todayValue(), -30) } } }),
    ]),
    canAssign
      ? db.membershipPlan.findMany({
          where: { isActive: true },
          orderBy: { durationDays: "asc" },
          select: { id: true, name: true, durationDays: true, price: true },
        })
      : Promise.resolve([]),
    db.memberAttendance.groupBy({
      by: ["date"],
      where: { memberId: id, date: { gte: calendarMonth.start, lt: calendarMonth.end } },
      _count: true,
    }),
  ])
  const [paymentTotals, membershipCount, visitCount, visitsLast30] = totals

  const toPeriod = (m: (typeof memberships)[number]) => ({
    planName: m.plan.name,
    startDate: m.startDate,
    endDate: m.endDate,
  })
  const current = memberships.find((m) => m.startDate <= now && m.endDate > now)
  const upcoming = memberships.filter((m) => m.startDate > now).at(-1)
  const lastEnded = memberships.find((m) => m.endDate <= now)
  const latest = memberships[0]
  const renewal = Boolean(latest && latest.endDate > now)

  const primaryAction =
    canAssign && plans.length > 0 ? (
      <AssignMembershipDialog
        memberId={member.id}
        memberName={member.name}
        plans={plans}
        defaultStart={toDateInput(renewal && latest ? latest.endDate : now)}
        renewal={renewal}
        trigger={
          <Button size="lg" className="w-full">
            {renewal ? <RefreshCwIcon /> : <IdCardIcon />}
            {renewal ? "Renew membership" : "Assign plan"}
          </Button>
        }
      />
    ) : null

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="-ml-2 self-start">
        <Link href="/members">
          <ArrowLeftIcon />
          All members
        </Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <aside className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]">
          <ProfileCard
            member={member}
            photoUrl={photoUrl("members", member.photo)}
            primaryAction={primaryAction}
            canEdit={can(user, "members:update")}
            canDelete={can(user, "members:delete")}
          />
        </aside>

        <div className="flex min-w-0 flex-col gap-6">
          <MembershipStatusCard
            current={current && toPeriod(current)}
            upcoming={upcoming && toPeriod(upcoming)}
            lastEnded={lastEnded && toPeriod(lastEnded)}
            now={now}
          />

          <StatTiles
            items={[
              { label: "Total paid", value: formatINR(paymentTotals._sum.amount ?? 0) },
              { label: "Visits, 30 days", value: String(visitsLast30) },
              { label: "Last visit", value: visits[0] ? formatDay(visits[0].date, "dd MMM") : "Never" },
              { label: "Member for", value: tenure(member.joinedAt, now) === "today" ? "Joined today" : tenure(member.joinedAt, now) },
            ]}
          />

          <Tabs
            defaultValue={tab && ["memberships", "attendance", "payments"].includes(tab) ? tab : "details"}
            className="gap-4"
          >
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <TabsList className="w-max">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="memberships">Memberships ({membershipCount})</TabsTrigger>
                <TabsTrigger value="attendance">Attendance ({visitCount})</TabsTrigger>
                <TabsTrigger value="payments">Payments ({paymentTotals._count})</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="details">
              <MemberDetails member={member} now={now} />
            </TabsContent>
            <TabsContent value="memberships">
              <MembershipHistory now={now} items={memberships.map((m) => ({ ...m, planName: m.plan.name }))} />
            </TabsContent>
            <TabsContent value="attendance" className="flex flex-col gap-4">
              <AttendanceCalendar
                year={calendarMonth.year}
                month={calendarMonth.month}
                marks={Object.fromEntries(
                  monthVisits.map((v) => [v.date.getUTCDate(), { kind: "visit" as const, count: v._count }]),
                )}
                basePath={`/members/${member.id}`}
                todayKey={todayInput()}
                legend="visits"
              />
              <AttendanceHistory items={visits} />
            </TabsContent>
            <TabsContent value="payments">
              <PaymentHistory items={payments.map((p) => ({ ...p, planName: p.membership?.plan.name ?? null }))} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  )
}
