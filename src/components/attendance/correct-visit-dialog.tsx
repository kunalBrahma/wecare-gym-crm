"use client"

import type * as React from "react"
import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { correctMemberAttendance } from "@/actions/attendance"
import { ResponsiveDialog } from "@/components/shared/responsive-dialog"
import { SubmitButton } from "@/components/shared/submit-button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { type CorrectMemberAttendanceInput, correctMemberAttendanceSchema } from "@/schemas/attendance"

export function CorrectVisitDialog({
  visit,
  trigger,
}: {
  visit: { id: string; name: string; dayLabel: string; checkIn: string; checkOut: string }
  trigger: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const defaults = { id: visit.id, checkIn: visit.checkIn, checkOut: visit.checkOut }
  const form = useForm<CorrectMemberAttendanceInput>({
    resolver: zodResolver(correctMemberAttendanceSchema),
    defaultValues: defaults,
  })

  function onSubmit(values: CorrectMemberAttendanceInput) {
    startTransition(async () => {
      const result = await correctMemberAttendance(values)
      if (!result.success) return void toast.error(result.error)
      toast.success("Visit corrected")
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
      title="Correct visit"
      description={`${visit.name} · ${visit.dayLabel}`}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <div className="grid grid-cols-2 gap-4">
            <Controller
              control={form.control}
              name="checkIn"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="visit-in">Check-in</FieldLabel>
                  <Input {...field} id="visit-in" type="time" aria-invalid={fieldState.invalid} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="checkOut"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="visit-out">Check-out</FieldLabel>
                  <Input {...field} value={field.value ?? ""} id="visit-out" type="time" aria-invalid={fieldState.invalid} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>
          <FieldDescription>Times are in IST. Your name is recorded as the editor.</FieldDescription>
          <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-end">
            Save correction
          </SubmitButton>
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  )
}
