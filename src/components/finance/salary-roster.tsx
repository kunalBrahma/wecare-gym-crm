"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { BanknoteIcon, CheckCircle2Icon, Trash2Icon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { deleteSalaryPayout, recordSalaryPayout } from "@/actions/finance"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { DatePicker } from "@/components/shared/date-picker"
import { MoneyInput } from "@/components/shared/money-input"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { ResponsiveDialog } from "@/components/shared/responsive-dialog"
import { SubmitButton } from "@/components/shared/submit-button"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { PaymentMethod } from "@/generated/prisma/enums"
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS } from "@/lib/constants"
import { formatDate, formatINR, toRupees } from "@/lib/format"
import { type SalaryPayoutInput, salaryPayoutSchema } from "@/schemas/finance"

export type SalaryRow = {
  employeeId: string
  name: string
  designation: string
  photoUrl: string | null
  salary: number
  payout: { id: string; amount: number; paidAt: string; method: PaymentMethod } | null
}

function PayoutDialog({
  row,
  year,
  month,
  monthLabel,
  today,
}: {
  row: SalaryRow
  year: number
  month: number
  monthLabel: string
  today: string
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const defaults: SalaryPayoutInput = {
    employeeId: row.employeeId,
    year,
    month,
    amount: toRupees(row.salary),
    method: "BANK_TRANSFER",
    paidAt: today,
    note: "",
  }
  const form = useForm<SalaryPayoutInput>({ resolver: zodResolver(salaryPayoutSchema), defaultValues: defaults })

  function onSubmit(values: SalaryPayoutInput) {
    startTransition(async () => {
      const result = await recordSalaryPayout(values)
      if (!result.success) return void toast.error(result.error)
      toast.success(`${result.data.name} paid for ${monthLabel}`)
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
      trigger={
        <Button>
          <BanknoteIcon />
          Record payout
        </Button>
      }
      title="Record salary payout"
      description={`${row.name} · ${monthLabel}`}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={form.control}
              name="amount"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="payout-amount">Amount</FieldLabel>
                  <MoneyInput
                    id="payout-amount"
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
              name="paidAt"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="payout-date">Paid on</FieldLabel>
                  <DatePicker
                    id="payout-date"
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
          <Controller
            control={form.control}
            name="method"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="payout-method">Paid by</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="payout-method" className="w-full">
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
          <Controller
            control={form.control}
            name="note"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="payout-note">Note (optional)</FieldLabel>
                <Input {...field} value={field.value ?? ""} id="payout-note" placeholder="Bonus, deduction, UTR no." />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-end">
            Record payout
          </SubmitButton>
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  )
}

export function SalaryRoster({
  rows,
  year,
  month,
  monthLabel,
  today,
  canRecord,
  canDelete,
}: {
  rows: SalaryRow[]
  year: number
  month: number
  monthLabel: string
  today: string
  canRecord: boolean
  canDelete: boolean
}) {
  return (
    <ul className="divide-y rounded-lg border">
      {rows.map((row) => (
        <li key={row.employeeId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <PersonAvatar name={row.name} photoUrl={row.photoUrl} size="md" />
            <div className="min-w-0">
              <Link href={`/employees/${row.employeeId}`} className="-my-2.5 inline-block py-2.5 max-w-full truncate align-bottom font-medium hover:underline">
                {row.name}
              </Link>
              <p className="truncate text-sm text-muted-foreground">
                {row.designation} · {formatINR(row.salary)}/month
              </p>
            </div>
          </div>
          {row.payout ? (
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <div className="text-sm sm:text-right">
                <p className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2Icon className="size-4 text-primary" /> Paid {formatINR(row.payout.amount)}
                </p>
                <p className="text-muted-foreground">
                  {formatDate(row.payout.paidAt)} · {PAYMENT_METHOD_LABELS[row.payout.method]}
                </p>
              </div>
              {canDelete && (
                <ConfirmDialog
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete payout for ${row.name}`}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2Icon />
                    </Button>
                  }
                  title="Delete this payout?"
                  description={`Removes ${row.name}'s ${monthLabel} payout of ${formatINR(row.payout.amount)}. Use this to fix a mistake.`}
                  successMessage="Payout deleted"
                  onConfirm={() => deleteSalaryPayout({ id: row.payout!.id })}
                />
              )}
            </div>
          ) : canRecord ? (
            <PayoutDialog row={row} year={year} month={month} monthLabel={monthLabel} today={today} />
          ) : (
            <span className="text-sm text-muted-foreground">Not paid</span>
          )}
        </li>
      ))}
    </ul>
  )
}
