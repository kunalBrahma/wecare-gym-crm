import type { Metadata } from "next"
import { UserCogIcon } from "lucide-react"

import { MonthNav } from "@/components/finance/month-nav"
import { SalaryRoster } from "@/components/finance/salary-roster"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatTiles } from "@/components/shared/stat-tiles"
import { todayInput } from "@/lib/attendance"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { currentMonthKey, financeMonthFromParam } from "@/lib/finance"
import { formatINR } from "@/lib/format"
import { param } from "@/lib/pagination"
import { can } from "@/lib/permissions"
import { photoUrl } from "@/lib/uploads"

export const metadata: Metadata = { title: "Salaries" }

export default async function SalariesPage(props: PageProps<"/finance/salaries">) {
  const user = await requireAccess("finance:read")
  const searchParams = await props.searchParams
  const month = financeMonthFromParam(param(searchParams, "month"))

  // Everyone on staff, plus anyone (even since terminated) who was paid for this month.
  const employees = await db.employee.findMany({
    where: {
      deletedAt: null,
      OR: [
        { status: { not: "TERMINATED" } },
        { salaryPayouts: { some: { year: month.year, month: month.month } } },
      ],
    },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      designation: true,
      photo: true,
      salary: true,
      salaryPayouts: {
        where: { year: month.year, month: month.month },
        take: 1,
        select: { id: true, amount: true, paidAt: true, method: true },
      },
    },
  })

  const paid = employees.filter((e) => e.salaryPayouts.length > 0)
  const unpaid = employees.filter((e) => e.salaryPayouts.length === 0)
  const paidTotal = paid.reduce((sum, e) => sum + e.salaryPayouts[0].amount, 0)
  const dueTotal = unpaid.reduce((sum, e) => sum + e.salary, 0)

  return (
    <>
      <PageHeader title="Salaries" description="One payout per employee per month. Payouts count as expenses.">
        <MonthNav monthKey={month.key} label={month.label} currentKey={currentMonthKey()} />
      </PageHeader>

      <StatTiles
        items={[
          { label: "Paid", value: `${paid.length} of ${employees.length}` },
          { label: "Paid out", value: formatINR(paidTotal) },
          { label: "Still due", value: formatINR(dueTotal) },
          { label: "Monthly payroll", value: formatINR(employees.reduce((s, e) => s + e.salary, 0)) },
        ]}
      />

      {employees.length === 0 ? (
        <EmptyState icon={UserCogIcon} title="No employees" description="Add employees to record salary payouts." />
      ) : (
        <SalaryRoster
          rows={employees.map((e) => ({
            employeeId: e.id,
            name: e.name,
            designation: e.designation,
            photoUrl: photoUrl("employees", e.photo),
            salary: e.salary,
            payout: e.salaryPayouts[0]
              ? { ...e.salaryPayouts[0], paidAt: e.salaryPayouts[0].paidAt.toISOString() }
              : null,
          }))}
          year={month.year}
          month={month.month}
          monthLabel={month.label}
          today={todayInput()}
          canRecord={can(user, "finance:create")}
          canDelete={can(user, "finance:delete")}
        />
      )}
    </>
  )
}
