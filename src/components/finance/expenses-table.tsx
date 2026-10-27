"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { PencilIcon, Trash2Icon } from "lucide-react"

import { deleteExpense } from "@/actions/finance"
import { ExpenseFormDialog } from "@/components/finance/expense-form-dialog"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { DataTable } from "@/components/shared/data-table"
import { Button } from "@/components/ui/button"
import type { PaymentMethod } from "@/generated/prisma/enums"
import { PAYMENT_METHOD_LABELS } from "@/lib/constants"
import { formatDate, formatINR, toRupees } from "@/lib/format"

export type ExpenseRow = {
  id: string
  categoryId: string
  categoryName: string
  amount: number
  date: string
  dateInput: string
  method: PaymentMethod
  note: string | null
  createdBy: string
}

function ExpenseActions({
  expense,
  categories,
  today,
  canEdit,
  canDelete,
}: {
  expense: ExpenseRow
  categories: { id: string; name: string }[]
  today: string
  canEdit: boolean
  canDelete: boolean
}) {
  return (
    <div className="flex justify-end gap-1">
      {canEdit && (
        <ExpenseFormDialog
          categories={categories}
          today={today}
          expense={{
            id: expense.id,
            categoryId: expense.categoryId,
            amount: toRupees(expense.amount),
            date: expense.dateInput,
            method: expense.method,
            note: expense.note ?? "",
          }}
          trigger={
            <Button variant="ghost" size="icon" aria-label="Edit expense">
              <PencilIcon />
            </Button>
          }
        />
      )}
      {canDelete && (
        <ConfirmDialog
          trigger={
            <Button variant="ghost" size="icon" aria-label="Delete expense" className="text-destructive hover:text-destructive">
              <Trash2Icon />
            </Button>
          }
          title="Delete this expense?"
          description={`${formatINR(expense.amount)} for ${expense.categoryName} on ${formatDate(expense.date)}. It is removed from totals and budgets.`}
          successMessage="Expense deleted"
          onConfirm={() => deleteExpense({ id: expense.id })}
        />
      )}
    </div>
  )
}

export function ExpensesTable({
  expenses,
  categories,
  today,
  canEdit,
  canDelete,
  total,
  page,
  pageSize,
}: {
  expenses: ExpenseRow[]
  categories: { id: string; name: string }[]
  today: string
  canEdit: boolean
  canDelete: boolean
  total: number
  page: number
  pageSize: number
}) {
  const actions = (e: ExpenseRow) => (
    <ExpenseActions expense={e} categories={categories} today={today} canEdit={canEdit} canDelete={canDelete} />
  )

  const columns: ColumnDef<ExpenseRow>[] = [
    { header: "Date", cell: ({ row }) => formatDate(row.original.date) },
    {
      header: "Category",
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="font-medium">{row.original.categoryName}</p>
          {row.original.note && <p className="truncate text-muted-foreground">{row.original.note}</p>}
        </div>
      ),
    },
    { header: "Paid by", cell: ({ row }) => PAYMENT_METHOD_LABELS[row.original.method] },
    { header: "Recorded by", cell: ({ row }) => <span className="text-muted-foreground">{row.original.createdBy}</span> },
    {
      header: () => <span className="block text-right">Amount</span>,
      id: "amount",
      cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.amount)}</span>,
    },
    { id: "actions", header: () => <span className="sr-only">Actions</span>, cell: ({ row }) => actions(row.original) },
  ]

  return (
    <DataTable
      columns={columns}
      data={expenses}
      total={total}
      page={page}
      pageSize={pageSize}
      getRowId={(e) => e.id}
      renderCard={(e) => (
        <div className="flex items-start gap-3 rounded-lg border p-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium">{e.categoryName}</p>
              <p className="font-semibold" data-numeric>
                {formatINR(e.amount)}
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              {formatDate(e.date)} · {PAYMENT_METHOD_LABELS[e.method]}
              {e.note && ` · ${e.note}`}
            </p>
          </div>
          {(canEdit || canDelete) && <div className="-mr-2 -mt-1">{actions(e)}</div>}
        </div>
      )}
    />
  )
}
