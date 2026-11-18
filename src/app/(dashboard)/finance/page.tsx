import type { Metadata } from "next"
import Link from "next/link"
import { PieChartIcon } from "lucide-react"

import { BreakdownChart } from "@/components/finance/breakdown-chart"
import { BudgetProgress } from "@/components/finance/budget-progress"
import { MonthNav } from "@/components/finance/month-nav"
import { TrendChart } from "@/components/finance/trend-chart"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatTiles } from "@/components/shared/stat-tiles"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  BUDGET_WARNING_PERCENT,
  budgetStatus,
  categoryBreakdown,
  currentMonthKey,
  financeMonthFromParam,
  monthlyTrend,
  monthTotals,
} from "@/lib/finance"
import { formatINR } from "@/lib/format"
import { param } from "@/lib/pagination"

export const metadata: Metadata = { title: "Finance" }

export default async function FinanceOverviewPage(props: PageProps<"/finance">) {
  const searchParams = await props.searchParams
  const month = financeMonthFromParam(param(searchParams, "month"))

  const [totals, breakdown, trend, budgets] = await Promise.all([
    monthTotals(month),
    categoryBreakdown(month),
    monthlyTrend(month),
    budgetStatus(month),
  ])

  const watch = budgets
    .filter((b) => b.budget !== null && (b.percent ?? 0) >= BUDGET_WARNING_PERCENT)
    .sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0))
  const budgetsSet = budgets.filter((b) => b.budget !== null).length

  return (
    <>
      <PageHeader title="Finance" description="Money in, money out, and how it compares to budget.">
        <MonthNav monthKey={month.key} label={month.label} currentKey={currentMonthKey()} />
      </PageHeader>

      <StatTiles
        items={[
          { label: "Income", value: formatINR(totals.income) },
          { label: "Expenses", value: formatINR(totals.expenses) },
          { label: "Staff salaries", value: formatINR(totals.payroll) },
          { label: totals.net < 0 ? "Net loss" : "Net", value: formatINR(totals.net) },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Income vs expenses</CardTitle>
            <CardDescription>Last 6 months. Expenses include staff salaries.</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart data={trend} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Where the money went</CardTitle>
            <CardDescription>{month.label}, by category</CardDescription>
          </CardHeader>
          <CardContent>
            {breakdown.length === 0 ? (
              <EmptyState icon={PieChartIcon} title="No spending yet" description="Expenses and salaries will show here." />
            ) : (
              <BreakdownChart data={breakdown} />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Budget alerts</CardTitle>
          <CardDescription>
            {budgetsSet === 0
              ? `No budgets set for ${month.label}.`
              : watch.length === 0
                ? `All ${budgetsSet} budgets are under ${BUDGET_WARNING_PERCENT}%.`
                : `Categories at ${BUDGET_WARNING_PERCENT}% of budget or more.`}
          </CardDescription>
          <CardAction>
            <Button variant="outline" asChild>
              <Link href={month.key === currentMonthKey() ? "/finance/budgets" : `/finance/budgets?month=${month.key}`}>
                {budgetsSet === 0 ? "Set budgets" : "All budgets"}
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
        {watch.length > 0 && (
          <CardContent className="grid gap-5 md:grid-cols-2">
            {watch.map((b) => (
              <div key={b.categoryId} className="flex flex-col gap-2">
                <p className="font-medium">{b.name}</p>
                <BudgetProgress spent={b.spent} budget={b.budget ?? 0} />
              </div>
            ))}
          </CardContent>
        )}
      </Card>
    </>
  )
}
