"use client"

import type * as React from "react"
import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { createPlan, updatePlan } from "@/actions/plans"
import { MoneyInput } from "@/components/shared/money-input"
import { ResponsiveDialog } from "@/components/shared/responsive-dialog"
import { SubmitButton } from "@/components/shared/submit-button"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { type PlanInput, planSchema } from "@/schemas/plan"

export type PlanFormValues = PlanInput & { id?: string }

const EMPTY: PlanInput = { name: "", durationDays: 30, price: Number.NaN, description: "", isActive: true }

export function PlanFormDialog({ plan, trigger }: { plan?: PlanFormValues; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const form = useForm<PlanInput>({
    resolver: zodResolver(planSchema),
    defaultValues: plan ?? EMPTY,
  })

  function onOpenChange(next: boolean) {
    if (pending) return
    setOpen(next)
    if (next) form.reset(plan ?? EMPTY)
  }

  function onSubmit(values: PlanInput) {
    startTransition(async () => {
      const result = plan?.id ? await updatePlan({ ...values, id: plan.id }) : await createPlan(values)
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success(plan?.id ? "Plan updated" : "Plan created")
      setOpen(false)
    })
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      trigger={trigger}
      title={plan?.id ? "Edit plan" : "New plan"}
      description="Price changes apply to new sales only."
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Controller
            control={form.control}
            name="name"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="plan-name">Name</FieldLabel>
                <Input {...field} id="plan-name" placeholder="Monthly" aria-invalid={fieldState.invalid} />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={form.control}
              name="durationDays"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="plan-days">Duration (days)</FieldLabel>
                  <Input
                    id="plan-days"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={Number.isNaN(field.value) ? "" : field.value}
                    onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : e.target.valueAsNumber)}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="price"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="plan-price">Price</FieldLabel>
                  <MoneyInput
                    id="plan-price"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>
          <Controller
            control={form.control}
            name="description"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="plan-description">Description</FieldLabel>
                <Textarea
                  {...field}
                  value={field.value ?? ""}
                  id="plan-description"
                  rows={2}
                  aria-invalid={fieldState.invalid}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor="plan-active">Available for sale</FieldLabel>
                  <FieldDescription>Inactive plans stay on existing memberships.</FieldDescription>
                </FieldContent>
                <Switch id="plan-active" checked={field.value} onCheckedChange={field.onChange} />
              </Field>
            )}
          />
          <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-end">
            {plan?.id ? "Save plan" : "Create plan"}
          </SubmitButton>
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  )
}
