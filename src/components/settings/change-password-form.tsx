"use client"

import { useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { changeOwnPassword } from "@/actions/settings"
import { PasswordInput } from "@/components/shared/password-input"
import { SubmitButton } from "@/components/shared/submit-button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { type ChangePasswordInput, changePasswordSchema } from "@/schemas/settings"

const EMPTY: ChangePasswordInput = { currentPassword: "", newPassword: "", confirmPassword: "" }

export function ChangePasswordForm() {
  const [pending, startTransition] = useTransition()
  const form = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema), defaultValues: EMPTY })

  function onSubmit(values: ChangePasswordInput) {
    startTransition(async () => {
      const result = await changeOwnPassword(values)
      if (!result.success) return void toast.error(result.error)
      toast.success("Password changed")
      form.reset(EMPTY)
    })
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Controller
          control={form.control}
          name="currentPassword"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="current-password">Current password</FieldLabel>
              <PasswordInput {...field} id="current-password" autoComplete="current-password" aria-invalid={fieldState.invalid} />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            control={form.control}
            name="newPassword"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="new-password">New password</FieldLabel>
                <PasswordInput {...field} id="new-password" autoComplete="new-password" aria-invalid={fieldState.invalid} />
                <FieldDescription>At least 8 characters.</FieldDescription>
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="confirmPassword"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="confirm-password">Confirm new password</FieldLabel>
                <PasswordInput {...field} id="confirm-password" autoComplete="new-password" aria-invalid={fieldState.invalid} />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
        </div>
        <div>
          <SubmitButton pending={pending}>Change password</SubmitButton>
        </div>
      </FieldGroup>
    </form>
  )
}
