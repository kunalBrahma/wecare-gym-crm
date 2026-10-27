"use client"

import type * as React from "react"
import { useState, useTransition } from "react"
import { addDays, format, parse } from "date-fns"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { assignMembership } from "@/actions/memberships"
import { DatePicker } from "@/components/shared/date-picker"
import { MoneyInput } from "@/components/shared/money-input"
import { ResponsiveDialog } from "@/components/shared/responsive-dialog"
import { SubmitButton } from "@/components/shared/submit-button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS } from "@/lib/constants"
import { formatINR, toRupees } from "@/lib/format"
import { type AssignMembershipInput, assignMembershipSchema } from "@/schemas/membership"

export type PlanOption = { id: string; name: string; durationDays: number; price: number }

export function AssignMembershipDialog({
  memberId,
  memberName,
  plans,
  defaultStart,
  renewal,
  trigger,
}: {
  memberId: string
  memberName: string
  plans: PlanOption[]
  defaultStart: string
  renewal: boolean
  trigger: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const empty: AssignMembershipInput = {
    memberId,
    planId: "",
    startDate: defaultStart,
    amount: Number.NaN,
    method: "UPI",
    note: "",
  }
  const form = useForm<AssignMembershipInput>({ resolver: zodResolver(assignMembershipSchema), defaultValues: empty })
  const [planId, startDate] = useWatch({ control: form.control, name: ["planId", "startDate"] })
  const plan = plans.find((p) => p.id === planId)

  const validTill =
    plan && startDate
      ? format(addDays(parse(startDate, "yyyy-MM-dd", new Date()), plan.durationDays - 1), "dd MMM yyyy")
      : null

  function onOpenChange(next: boolean) {
    if (pending) return
    setOpen(next)
    if (next) form.reset(empty)
  }

  function onSubmit(values: AssignMembershipInput) {
    startTransition(async () => {
      const result = await assignMembership(values)
      if (!result.success) return void toast.error(result.error)
      toast.success(`${result.data.planName} ${renewal ? "renewal" : "membership"} added for ${memberName}`)
      setOpen(false)
    })
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      trigger={trigger}
      title={renewal ? "Renew membership" : "Assign membership"}
      description={memberName}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Controller
            control={form.control}
            name="planId"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="plan">Plan</FieldLabel>
                <Select
                  value={field.value || undefined}
                  onValueChange={(value) => {
                    field.onChange(value)
                    const selected = plans.find((p) => p.id === value)
                    if (selected) form.setValue("amount", toRupees(selected.price), { shouldValidate: true })
                  }}
                >
                  <SelectTrigger id="plan" className="w-full" aria-invalid={fieldState.invalid}>
                    <SelectValue placeholder="Choose a plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {plans.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} · {p.durationDays} days · {formatINR(p.price)}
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
            name="startDate"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="startDate">Starts on</FieldLabel>
                <DatePicker id="startDate" value={field.value} onChange={field.onChange} invalid={fieldState.invalid} />
                {validTill && <FieldDescription>Valid till {validTill}</FieldDescription>}
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={form.control}
              name="amount"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="amount">Amount paid</FieldLabel>
                  <MoneyInput
                    id="amount"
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
            <Controller
              control={form.control}
              name="method"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="method">Paid by</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="method" className="w-full">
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
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>
          <Controller
            control={form.control}
            name="note"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="note">Note (optional)</FieldLabel>
                <Input {...field} value={field.value ?? ""} id="note" placeholder="Discount, reference no." />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-end">
            {renewal ? "Renew" : "Assign"} and record payment
          </SubmitButton>
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  )
}
