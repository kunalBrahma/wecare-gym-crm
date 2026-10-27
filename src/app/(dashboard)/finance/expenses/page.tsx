import type { Metadata } from "next"
import { PlusIcon, ReceiptIcon } from "lucide-react"

import { DateRangeFilter } from "@/components/finance/date-range-filter"
import { ExpenseFormDialog } from "@/components/finance/expense-form-dialog"
import { ExpensesTable } from "@/components/finance/expenses-table"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { SelectFilter } from "@/components/shared/url-filters"
import { Button } from "@/components/ui/button"
import type { Prisma } from "@/generated/prisma/client"
import { PaymentMethod } from "@/generated/prisma/enums"
import { todayInput } from "@/lib/attendance"
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS } from "@/lib/constants"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { dateInputToIST, formatINR, toDateInput } from "@/lib/format"
import { pageParams, param } from "@/lib/pagination"
import { can } from "@/lib/permissions"

export const metadata: Metadata = { title: "Expenses" }

const DATE = /^\d{4}-\d{2}-\d{2}$/

export default async function ExpensesPage(props: PageProps<"/finance/expenses">) {
  const user = await requireAccess("finance:read")
  const searchParams = await props.searchParams
  const { page, pageSize, skip, take } = pageParams(searchParams)
  const today = todayInput()
  const fromParam = param(searchParams, "from")
  const toParam = param(searchParams, "to")
  // Default range: this month so far.
  const from = fromParam && DATE.test(fromParam) ? fromParam : `${today.slice(0, 7)}-01`
  const to = toParam && DATE.test(toParam) ? toParam : today
  const category = param(searchParams, "category")
  const method = param(searchParams, "method")

  const toEnd = new Date(dateInputToIST(to).getTime() + 86_400_000)
  const where: Prisma.ExpenseWhereInput = {
    deletedAt: null,
    date: { gte: dateInputToIST(from), lt: toEnd },
    ...(category && { categoryId: category }),
    ...(method && (Object.values(PaymentMethod) as string[]).includes(method) && { method: method as PaymentMethod }),
  }

  const [expenses, total, sum, categories] = await Promise.all([
    db.expense.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip,
      take,
      select: {
        id: true,
        categoryId: true,
        amount: true,
        date: true,
        method: true,
        note: true,
        category: { select: { name: true } },
        createdBy: { select: { name: true } },
      },
    }),
    db.expense.count({ where }),
    db.expense.aggregate({ where, _sum: { amount: true } }),
    db.expenseCategory.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ])

  const canCreate = can(user, "finance:create")

  return (
    <>
      <PageHeader title="Expenses" description={`${total} ${total === 1 ? "expense" : "expenses"} · ${formatINR(sum._sum.amount ?? 0)} total`}>
        {canCreate && categories.length > 0 && (
          <ExpenseFormDialog
            categories={categories}
            today={today}
            trigger={
              <Button>
                <PlusIcon />
                Record expense
              </Button>
            }
          />
        )}
      </PageHeader>

      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap">
        <DateRangeFilter from={from} to={to} today={today} />
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <SelectFilter
            label="Category"
            paramKey="category"
            allLabel="All categories"
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />
          <SelectFilter
            label="Paid by"
            paramKey="method"
            allLabel="Any method"
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
          />
        </div>
      </div>

      {expenses.length === 0 ? (
        <EmptyState
          icon={ReceiptIcon}
          title="No expenses in this range"
          description={categories.length === 0 ? "Add an expense category first." : "Try a wider date range or record an expense."}
        />
      ) : (
        <ExpensesTable
          expenses={expenses.map((e) => ({
            id: e.id,
            categoryId: e.categoryId,
            categoryName: e.category.name,
            amount: e.amount,
            date: e.date.toISOString(),
            dateInput: toDateInput(e.date),
            method: e.method,
            note: e.note,
            createdBy: e.createdBy.name,
          }))}
          categories={categories}
          today={today}
          canEdit={can(user, "finance:update")}
          canDelete={can(user, "finance:delete")}
          total={total}
          page={page}
          pageSize={pageSize}
        />
      )}
    </>
  )
}
