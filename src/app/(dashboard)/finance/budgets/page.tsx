import type { Metadata } from "next"
import { PencilIcon, PlusIcon, TargetIcon } from "lucide-react"

import { BudgetDialog, CopyBudgetsButton } from "@/components/finance/budget-dialog"
import { BudgetProgress } from "@/components/finance/budget-progress"
import { MonthNav } from "@/components/finance/month-nav"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatTiles } from "@/components/shared/stat-tiles"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { MONTH_NAMES } from "@/lib/constants"
import { requireAccess } from "@/lib/dal"
import { budgetStatus, currentMonthKey, financeMonthFromParam } from "@/lib/finance"
import { formatINR, toRupees } from "@/lib/format"
import { param } from "@/lib/pagination"
import { can } from "@/lib/permissions"

export const metadata: Metadata = { title: "Budgets" }

export default async function BudgetsPage(props: PageProps<"/finance/budgets">) {
  const user = await requireAccess("finance:read")
  const searchParams = await props.searchParams
  const month = financeMonthFromParam(param(searchParams, "month"))
  const rows = await budgetStatus(month)
  const canEdit = can(user, "finance:update")

  const withBudget = rows.filter((r) => r.budget !== null)
  const totalBudget = withBudget.reduce((sum, r) => sum + (r.budget ?? 0), 0)
  const totalSpent = rows.reduce((sum, r) => sum + r.spent, 0)
  const unbudgetedSpend = rows.filter((r) => r.budget === null).reduce((sum, r) => sum + r.spent, 0)
  const previous = new Date(Date.UTC(month.year, month.month - 2, 1))
  const previousLabel = MONTH_NAMES[previous.getUTCMonth()]

  return (
    <>
      <PageHeader title="Budgets" description="Monthly limits per expense category. Salaries are tracked separately.">
        <MonthNav monthKey={month.key} label={month.label} currentKey={currentMonthKey()} />
      </PageHeader>

      <StatTiles
        items={[
          { label: "Budgeted", value: formatINR(totalBudget) },
          { label: "Spent", value: formatINR(totalSpent) },
          { label: "Left", value: formatINR(Math.max(0, totalBudget - (totalSpent - unbudgetedSpend))) },
          { label: "Spent without a budget", value: formatINR(unbudgetedSpend) },
        ]}
      />

      {canEdit && withBudget.length === 0 && rows.length > 0 && (
        <div>
          <CopyBudgetsButton year={month.year} month={month.month} previousLabel={previousLabel} />
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState icon={TargetIcon} title="No categories" description="Add expense categories to set budgets." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <Card key={r.categoryId} className="py-0">
              <CardContent className="flex flex-col gap-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{r.name}</p>
                  {canEdit && (
                    <BudgetDialog
                      categoryId={r.categoryId}
                      categoryName={r.name}
                      monthLabel={month.label}
                      year={month.year}
                      month={month.month}
                      current={r.budget === null ? null : toRupees(r.budget)}
                      trigger={
                        <Button variant="ghost" size="sm" className="h-10 md:h-7">
                          {r.budget === null ? <PlusIcon /> : <PencilIcon />}
                          {r.budget === null ? "Set budget" : "Edit"}
                        </Button>
                      }
                    />
                  )}
                </div>
                {r.budget === null ? (
                  <p className="text-sm text-muted-foreground">
                    No budget · {formatINR(r.spent)} spent
                  </p>
                ) : (
                  <BudgetProgress spent={r.spent} budget={r.budget} />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
