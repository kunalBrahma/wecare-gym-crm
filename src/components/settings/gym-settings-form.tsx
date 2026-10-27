"use client"

import { useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { updateGymSettings } from "@/actions/settings"
import { PhoneInput } from "@/components/shared/phone-input"
import { SubmitButton } from "@/components/shared/submit-button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { type GymSettingsInput, gymSettingsSchema } from "@/schemas/settings"

export function GymSettingsForm({ defaultValues, readOnly }: { defaultValues: GymSettingsInput; readOnly: boolean }) {
  const [pending, startTransition] = useTransition()
  const form = useForm<GymSettingsInput>({ resolver: zodResolver(gymSettingsSchema), defaultValues })

  function onSubmit(values: GymSettingsInput) {
    startTransition(async () => {
      const result = await updateGymSettings(values)
      if (!result.success) return void toast.error(result.error)
      toast.success("Gym details saved")
      form.reset(values)
    })
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <fieldset disabled={readOnly || pending} className="contents">
        <FieldGroup>
          <Controller
            control={form.control}
            name="name"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="gym-name">Gym name</FieldLabel>
                <Input {...field} id="gym-name" aria-invalid={fieldState.invalid} />
                <FieldDescription>Shown in the sidebar.</FieldDescription>
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={form.control}
              name="phone"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="gym-phone">Phone</FieldLabel>
                  <PhoneInput {...field} value={field.value ?? ""} id="gym-phone" aria-invalid={fieldState.invalid} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="email"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="gym-email">Email</FieldLabel>
                  <Input {...field} value={field.value ?? ""} id="gym-email" type="email" aria-invalid={fieldState.invalid} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>
          <Controller
            control={form.control}
            name="address"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="gym-address">Address</FieldLabel>
                <Textarea {...field} value={field.value ?? ""} id="gym-address" rows={3} aria-invalid={fieldState.invalid} />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          {!readOnly && (
            <div>
              <SubmitButton pending={pending} disabled={!form.formState.isDirty}>
                Save details
              </SubmitButton>
            </div>
          )}
        </FieldGroup>
      </fieldset>
    </form>
  )
}
