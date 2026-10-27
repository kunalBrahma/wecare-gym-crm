"use client"

import type * as React from "react"
import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { copyPreviousBudgets, setBudget } from "@/actions/finance"
import { MoneyInput } from "@/components/shared/money-input"
import { ResponsiveDialog } from "@/components/shared/responsive-dialog"
import { SubmitButton } from "@/components/shared/submit-button"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { type BudgetInput, budgetSchema } from "@/schemas/finance"

export function BudgetDialog({
  categoryId,
  categoryName,
  monthLabel,
  year,
  month,
  current,
  trigger,
}: {
  categoryId: string
  categoryName: string
  monthLabel: string
  year: number
  month: number
  /** Current budget in rupees, or null when none is set. */
  current: number | null
  trigger: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const defaults: BudgetInput = { categoryId, year, month, amount: current ?? Number.NaN }
  const form = useForm<BudgetInput>({ resolver: zodResolver(budgetSchema), defaultValues: defaults })

  function onSubmit(values: BudgetInput) {
    startTransition(async () => {
      const result = await setBudget(values)
      if (!result.success) return void toast.error(result.error)
      toast.success(result.data.removed ? `${categoryName} budget removed` : `${categoryName} budget saved`)
      setOpen(false)
    })
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return
        setOpen(next)
        if (next) form.reset(defaults)
      }}
      trigger={trigger}
      title={`${categoryName} budget`}
      description={monthLabel}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Controller
            control={form.control}
            name="amount"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="budget-amount">Monthly budget</FieldLabel>
                <MoneyInput
                  id="budget-amount"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value}
                  onChange={field.onChange}
                  aria-invalid={fieldState.invalid}
                  autoFocus
                />
                <FieldDescription>Enter 0 to remove the budget for this month.</FieldDescription>
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-end">
            Save budget
          </SubmitButton>
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  )
}

export function CopyBudgetsButton({ year, month, previousLabel }: { year: number; month: number; previousLabel: string }) {
  const [pending, startTransition] = useTransition()
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await copyPreviousBudgets({ year, month })
          if (!result.success) return void toast.error(result.error)
          toast.success(
            result.data.copied === 0
              ? "Every category already has a budget this month."
              : `Copied ${result.data.copied} ${result.data.copied === 1 ? "budget" : "budgets"} from ${previousLabel}`,
          )
        })
      }
    >
      {pending && <Spinner />}
      Copy {previousLabel} budgets
    </Button>
  )
}
