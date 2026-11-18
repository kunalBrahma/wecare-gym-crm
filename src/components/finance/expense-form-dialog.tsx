"use client"

import type * as React from "react"
import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { createExpense, updateExpense } from "@/actions/finance"
import { DatePicker } from "@/components/shared/date-picker"
import { MoneyInput } from "@/components/shared/money-input"
import { ResponsiveDialog } from "@/components/shared/responsive-dialog"
import { SubmitButton } from "@/components/shared/submit-button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS } from "@/lib/constants"
import { type ExpenseInput, expenseSchema } from "@/schemas/finance"

export function ExpenseFormDialog({
  categories,
  expense,
  today,
  trigger,
}: {
  categories: { id: string; name: string }[]
  expense?: ExpenseInput & { id: string }
  today: string
  trigger: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const empty: ExpenseInput = { categoryId: "", amount: Number.NaN, date: today, method: "UPI", note: "" }
  const form = useForm<ExpenseInput>({ resolver: zodResolver(expenseSchema), defaultValues: expense ?? empty })

  function onSubmit(values: ExpenseInput) {
    startTransition(async () => {
      const result = expense ? await updateExpense({ ...values, id: expense.id }) : await createExpense(values)
      if (!result.success) return void toast.error(result.error)
      toast.success(expense ? "Expense updated" : "Expense recorded")
      setOpen(false)
    })
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return
        setOpen(next)
        if (next) form.reset(expense ?? empty)
      }}
      trigger={trigger}
      title={expense ? "Edit expense" : "Record expense"}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={form.control}
              name="amount"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="expense-amount">Amount</FieldLabel>
                  <MoneyInput
                    id="expense-amount"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                    aria-invalid={fieldState.invalid}
                    autoFocus
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="date"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="expense-date">Date</FieldLabel>
                  <DatePicker
                    id="expense-date"
                    value={field.value}
                    onChange={field.onChange}
                    invalid={fieldState.invalid}
                    maxDate={today}
                    toYear={Number(today.slice(0, 4))}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={form.control}
              name="categoryId"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="expense-category">Category</FieldLabel>
                  <Select value={field.value || undefined} onValueChange={field.onChange}>
                    <SelectTrigger id="expense-category" className="w-full" aria-invalid={fieldState.invalid}>
                      <SelectValue placeholder="Choose" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="method"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="expense-method">Paid by</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="expense-method" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m} value={m}>
                          {PAYMENT_METHOD_LABELS[m]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          </div>
          <Controller
            control={form.control}
            name="note"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="expense-note">Note (optional)</FieldLabel>
                <Input {...field} value={field.value ?? ""} id="expense-note" placeholder="Vendor, bill no." />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-end">
            {expense ? "Save changes" : "Record expense"}
          </SubmitButton>
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  )
}
