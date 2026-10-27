import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"

import { EmployeeAttendanceHistory, SalaryPayoutHistory } from "@/components/employees/employee-history"
import { EmployeeProfileCard } from "@/components/employees/employee-profile-card"
import { StatTiles } from "@/components/shared/stat-tiles"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MONTH_NAMES } from "@/lib/constants"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { currentIstMonth, formatDate, formatDay, formatINR, tenure } from "@/lib/format"
import { can } from "@/lib/permissions"

export async function generateMetadata(props: PageProps<"/employees/[id]">): Promise<Metadata> {
  const { id } = await props.params
  const employee = await db.employee.findFirst({ where: { id, deletedAt: null }, select: { name: true } })
  return { title: employee?.name ?? "Employee" }
}

const HISTORY_LIMIT = 31

export default async function EmployeeProfilePage(props: PageProps<"/employees/[id]">) {
  const user = await requireAccess("employees:read")
  const { id } = await props.params
  const employee = await db.employee.findFirst({ where: { id, deletedAt: null } })
  if (!employee) notFound()

  const now = new Date()
  const { year, month } = currentIstMonth()
  // `date` is a calendar day stored at UTC midnight.
  const monthStart = new Date(Date.UTC(year, month - 1, 1))
  const nextMonthStart = new Date(Date.UTC(year, month, 1))

  const [attendance, payouts, monthCounts, attendanceTotal, payoutTotals] = await Promise.all([
    db.employeeAttendance.findMany({
      where: { employeeId: id },
      orderBy: { date: "desc" },
      take: HISTORY_LIMIT,
      select: { id: true, date: true, checkIn: true, checkOut: true, status: true, note: true },
    }),
    db.salaryPayout.findMany({
      where: { employeeId: id },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      take: 24,
      select: { id: true, month: true, year: true, amount: true, paidAt: true, method: true },
    }),
    db.employeeAttendance.groupBy({
      by: ["status"],
      where: { employeeId: id, date: { gte: monthStart, lt: nextMonthStart } },
      _count: true,
    }),
    db.employeeAttendance.count({ where: { employeeId: id } }),
    db.salaryPayout.aggregate({ where: { employeeId: id, year }, _sum: { amount: true }, _count: true }),
  ])

  const count = (status: string) => monthCounts.find((c) => c.status === status)?._count ?? 0
  const presentDays = count("PRESENT") + count("HALF_DAY") / 2
  const lastCheckIn = attendance.find((a) => a.checkIn)
  const thisMonthPaid = payouts.find((p) => p.year === year && p.month === month)

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="-ml-2 self-start">
        <Link href="/employees">
          <ArrowLeftIcon />
          All employees
        </Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <aside className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]">
          <EmployeeProfileCard
            employee={employee}
            canEdit={can(user, "employees:update")}
            canDelete={can(user, "employees:delete")}
          />
        </aside>

        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardDescription>Monthly salary</CardDescription>
              <CardTitle className="text-3xl font-semibold tracking-tight" data-numeric>
                {formatINR(employee.salary)}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <p className="rounded-lg bg-muted px-3 py-2.5 text-sm">
                {thisMonthPaid
                  ? `${MONTH_NAMES[month - 1]} salary paid on ${formatDate(thisMonthPaid.paidAt)}`
                  : `${MONTH_NAMES[month - 1]} salary not paid yet`}
              </p>
              <p className="rounded-lg bg-muted px-3 py-2.5 text-sm">
                {tenure(employee.joinedAt, now) === "today" ? "Joined today" : `With the gym for ${tenure(employee.joinedAt, now)}`}
              </p>
            </CardContent>
          </Card>

          <StatTiles
            items={[
              { label: `Present, ${MONTH_NAMES[month - 1]}`, value: `${presentDays} days` },
              { label: `Leave, ${MONTH_NAMES[month - 1]}`, value: `${count("LEAVE")} days` },
              { label: "Last check-in", value: lastCheckIn ? formatDay(lastCheckIn.date, "dd MMM") : "Never" },
              { label: `Paid in ${year}`, value: formatINR(payoutTotals._sum.amount ?? 0) },
            ]}
          />

          <Tabs defaultValue="details" className="gap-4">
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <TabsList className="w-max">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="attendance">Attendance ({attendanceTotal})</TabsTrigger>
                <TabsTrigger value="payouts">Salary payouts ({payouts.length})</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="details">
              <Card>
                <CardContent>
                  <dl className="divide-y">
                    {[
                      ["Designation", employee.designation],
                      ["Email", employee.email],
                      ["Address", employee.address],
                      ["Joined", formatDate(employee.joinedAt)],
                    ].map(([label, value]) => (
                      <div key={label} className="grid gap-0.5 py-3 first:pt-0 last:pb-0 sm:grid-cols-[10rem_1fr] sm:gap-4">
                        <dt className="text-sm text-muted-foreground">{label}</dt>
                        <dd className="min-w-0 break-words whitespace-pre-line">
                          {value || <span className="text-muted-foreground">Not added</span>}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="attendance">
              <EmployeeAttendanceHistory items={attendance} />
            </TabsContent>
            <TabsContent value="payouts">
              <SalaryPayoutHistory items={payouts} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  )
}
