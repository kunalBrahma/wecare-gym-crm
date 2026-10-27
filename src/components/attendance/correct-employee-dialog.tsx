"use client"

import type * as React from "react"
import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { correctEmployeeAttendance } from "@/actions/attendance"
import { ResponsiveDialog } from "@/components/shared/responsive-dialog"
import { SubmitButton } from "@/components/shared/submit-button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AttendanceStatus } from "@/generated/prisma/enums"
import { ATTENDANCE_STATUS_LABELS } from "@/lib/constants"
import { type CorrectEmployeeAttendanceInput, correctEmployeeAttendanceSchema } from "@/schemas/attendance"

export function CorrectEmployeeDialog({
  defaults,
  name,
  dayLabel,
  trigger,
}: {
  defaults: CorrectEmployeeAttendanceInput
  name: string
  dayLabel: string
  trigger: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const form = useForm<CorrectEmployeeAttendanceInput>({
    resolver: zodResolver(correctEmployeeAttendanceSchema),
    defaultValues: defaults,
  })

  function onSubmit(values: CorrectEmployeeAttendanceInput) {
    startTransition(async () => {
      const result = await correctEmployeeAttendance(values)
      if (!result.success) return void toast.error(result.error)
      toast.success("Attendance saved")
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
      title="Edit attendance"
      description={`${name} · ${dayLabel}`}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Controller
            control={form.control}
            name="status"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="emp-status">Status</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="emp-status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(AttendanceStatus).map((s) => (
                      <SelectItem key={s} value={s}>
                        {ATTENDANCE_STATUS_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
            <Controller
              control={form.control}
              name="checkIn"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="emp-in">Check-in</FieldLabel>
                  <Input {...field} value={field.value ?? ""} id="emp-in" type="time" aria-invalid={fieldState.invalid} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="checkOut"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="emp-out">Check-out</FieldLabel>
                  <Input {...field} value={field.value ?? ""} id="emp-out" type="time" aria-invalid={fieldState.invalid} />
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
                <FieldLabel htmlFor="emp-note">Note (optional)</FieldLabel>
                <Input {...field} value={field.value ?? ""} id="emp-note" placeholder="Sick leave, swapped shift…" />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <FieldDescription>Times are in IST. Your name is recorded as the editor.</FieldDescription>
          <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-end">
            Save
          </SubmitButton>
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  )
}
