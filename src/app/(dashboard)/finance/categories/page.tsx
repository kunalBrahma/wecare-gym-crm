import type { Metadata } from "next"
import { PlusIcon, TagsIcon } from "lucide-react"

import { CategoryDialog, CategoryList } from "@/components/finance/category-manager"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { financeMonthFromParam } from "@/lib/finance"
import { can } from "@/lib/permissions"

export const metadata: Metadata = { title: "Expense categories" }

export default async function CategoriesPage() {
  const user = await requireAccess("finance:read")
  const month = financeMonthFromParam(undefined)

  const [categories, monthSpend] = await Promise.all([
    db.expenseCategory.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, _count: { select: { expenses: { where: { deletedAt: null } } } } },
    }),
    db.expense.groupBy({
      by: ["categoryId"],
      where: { deletedAt: null, date: { gte: month.start, lt: month.end } },
      _sum: { amount: true },
    }),
  ])
  const spendBy = new Map(monthSpend.map((s) => [s.categoryId, s._sum.amount ?? 0]))

  return (
    <>
      <PageHeader title="Expense categories" description="Used to group expenses and set budgets. Salaries are tracked separately.">
        {can(user, "finance:create") && (
          <CategoryDialog
            trigger={
              <Button>
                <PlusIcon />
                New category
              </Button>
            }
          />
        )}
      </PageHeader>

      {categories.length === 0 ? (
        <EmptyState icon={TagsIcon} title="No categories yet" description="Add categories like Rent, Electricity or Equipment." />
      ) : (
        <CategoryList
          categories={categories.map((c) => ({
            id: c.id,
            name: c.name,
            expenseCount: c._count.expenses,
            monthSpend: spendBy.get(c.id) ?? 0,
          }))}
          monthLabel={month.label}
          canEdit={can(user, "finance:update")}
          canDelete={can(user, "finance:delete")}
        />
      )}
    </>
  )
}
