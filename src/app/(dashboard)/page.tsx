import Link from "next/link"
import { ArrowRightIcon, CalendarCheckIcon, CalendarClockIcon, HistoryIcon, LayoutDashboardIcon, ReceiptIcon, UserPlusIcon } from "lucide-react"

import { ActivityList } from "@/components/admin/activity-list"
import { AttendanceTrendChart } from "@/components/dashboard/attendance-trend-chart"
import { TrendChart } from "@/components/finance/trend-chart"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { StatTiles } from "@/components/shared/stat-tiles"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { activityTargetNames } from "@/lib/activity-targets"
import { EXPIRING_WINDOW_DAYS } from "@/lib/constants"
import { requireUser } from "@/lib/dal"
import { attendanceTrend, expiringMemberships, memberCounts, todayAttendance } from "@/lib/dashboard"
import { db } from "@/lib/db"
import { financeMonthFromParam, monthlyTrend, monthTotals } from "@/lib/finance"
import { formatDate, formatINR, lastValidDay, toIST } from "@/lib/format"
import { syncMemberStatuses } from "@/lib/members"
import { can, isAdmin } from "@/lib/permissions"
import { photoUrl } from "@/lib/uploads"

function greeting(): string {
  const hour = toIST(new Date()).getHours()
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
}

export default async function DashboardPage() {
  const user = await requireUser()
  const showMembers = can(user, "members:read")
  const showAttendance = can(user, "attendance:read")
  const showFinance = can(user, "finance:read")
  const showActivity = isAdmin(user)

  if (showMembers) await syncMemberStatuses()
  const month = financeMonthFromParam(undefined)

  const [members, today, totals, trend, visits, expiring, activity] = await Promise.all([
    showMembers ? memberCounts() : null,
    showAttendance ? todayAttendance() : null,
    showFinance ? monthTotals(month) : null,
    showFinance ? monthlyTrend(month) : null,
    showAttendance ? attendanceTrend(30) : null,
    showMembers ? expiringMemberships() : null,
    showActivity
      ? db.activityLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 8,
          select: { id: true, action: true, entity: true, entityId: true, createdAt: true, user: { select: { name: true } } },
        })
      : null,
  ])
  const targetNames = activity ? await activityTargetNames(activity) : {}

  const tiles = [
    ...(members
      ? [{ label: "Active members", value: String(members.active), hint: `of ${members.total} · ${members.newThisMonth} joined in 30 days` }]
      : []),
    ...(today
      ? [{ label: "Members present today", value: String(today.membersPresent), hint: `${today.staffPresent} of ${today.staffTotal} staff present` }]
      : []),
    ...(totals
      ? [
          { label: `Income, ${month.label}`, value: formatINR(totals.income), hint: `${totals.paymentCount} payments` },
          { label: `Expenses, ${month.label}`, value: formatINR(totals.outgoing), hint: "Including salaries" },
        ]
      : []),
  ]

  const quickActions = [
    ...(can(user, "attendance:create") ? [{ href: "/attendance" as const, label: "Check in", icon: CalendarCheckIcon }] : []),
    ...(can(user, "members:create") ? [{ href: "/members/new" as const, label: "Add member", icon: UserPlusIcon }] : []),
    ...(can(user, "finance:create") ? [{ href: "/finance/expenses" as const, label: "Record expense", icon: ReceiptIcon }] : []),
  ]

  const nothingToShow = !showMembers && !showAttendance && !showFinance && !showActivity

  return (
    <>
      <PageHeader title={`${greeting()}, ${user.name.split(" ")[0]}`} description={formatDate(new Date(), "EEEE, dd MMMM yyyy")}>
        {quickActions.map(({ href, label, icon: Icon }, i) => (
          <Button key={href} variant={i === 0 ? "default" : "outline"} asChild>
            <Link href={href}>
              <Icon />
              {label}
            </Link>
          </Button>
        ))}
      </PageHeader>

      {nothingToShow && (
        <EmptyState
          icon={LayoutDashboardIcon}
          title="Nothing to show yet"
          description="Your account has no module access. Ask your admin for the permissions you need."
        />
      )}

      {tiles.length > 0 && <StatTiles items={tiles} />}

      {(trend || visits) && (
        <div className="grid gap-6 xl:grid-cols-2">
          {trend && (
            <Card>
              <CardHeader>
                <CardTitle>Income vs expenses</CardTitle>
                <CardDescription>Last 6 months</CardDescription>
                <CardAction>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/finance">
                      Finance <ArrowRightIcon />
                    </Link>
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent>
                <TrendChart data={trend} />
              </CardContent>
            </Card>
          )}
          {visits && (
            <Card>
              <CardHeader>
                <CardTitle>Member check-ins</CardTitle>
                <CardDescription>
                  Last 30 days · {visits.reduce((s, d) => s + d.visits, 0)} visits
                </CardDescription>
                <CardAction>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/attendance">
                      Attendance <ArrowRightIcon />
                    </Link>
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent>
                <AttendanceTrendChart data={visits} />
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {(expiring || activity) && (
        <div className="grid gap-6 xl:grid-cols-2">
          {expiring && (
            <Card>
              <CardHeader>
                <CardTitle>Expiring soon</CardTitle>
                <CardDescription>
                  {expiring.total === 0
                    ? `No memberships end in the next ${EXPIRING_WINDOW_DAYS} days.`
                    : `${expiring.total} ${expiring.total === 1 ? "membership ends" : "memberships end"} in the next ${EXPIRING_WINDOW_DAYS} days with no renewal.`}
                </CardDescription>
                {expiring.total > expiring.items.length && (
                  <CardAction>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href="/members?status=expiring">
                        See all <ArrowRightIcon />
                      </Link>
                    </Button>
                  </CardAction>
                )}
              </CardHeader>
              {expiring.items.length > 0 ? (
                <CardContent>
                  <ul className="-my-2 divide-y">
                    {expiring.items.map((m) => (
                      <li key={m.id}>
                        <Link href={`/members/${m.id}`} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                          <PersonAvatar name={m.name} photoUrl={photoUrl("members", m.photo)} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{m.name}</p>
                            <p className="truncate text-sm text-muted-foreground">
                              {m.memberships[0].plan.name} · <span className="font-mono">{m.memberCode}</span>
                            </p>
                          </div>
                          <span className="shrink-0 text-sm" data-numeric>
                            Ends {formatDate(lastValidDay(m.memberships[0].endDate), "dd MMM")}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              ) : (
                <CardContent>
                  <div className="flex items-center gap-3 rounded-lg bg-muted px-3 py-3 text-sm text-muted-foreground">
                    <CalendarClockIcon className="size-4" /> All caught up.
                  </div>
                </CardContent>
              )}
            </Card>
          )}
          {activity && (
            <Card>
              <CardHeader>
                <CardTitle>Recent activity</CardTitle>
                <CardDescription>Latest changes by staff</CardDescription>
                <CardAction>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/admin/activity">
                      All activity <ArrowRightIcon />
                    </Link>
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent>
                {activity.length === 0 ? (
                  <div className="flex items-center gap-3 rounded-lg bg-muted px-3 py-3 text-sm text-muted-foreground">
                    <HistoryIcon className="size-4" /> No activity yet.
                  </div>
                ) : (
                  <ActivityList items={activity} targetNames={targetNames} framed={false} />
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </>
  )
}
