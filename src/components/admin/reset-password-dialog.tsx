"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { KeyRoundIcon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { resetUserPassword } from "@/actions/admin"
import { PasswordInput } from "@/components/shared/password-input"
import { ResponsiveDialog } from "@/components/shared/responsive-dialog"
import { SubmitButton } from "@/components/shared/submit-button"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { type ResetPasswordInput, resetPasswordSchema } from "@/schemas/user"

export function ResetPasswordDialog({ userId, userName }: { userId: string; userName: string }) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { id: userId, password: "", confirmPassword: "" },
  })

  function onOpenChange(next: boolean) {
    if (pending) return
    setOpen(next)
    if (!next) form.reset()
  }

  function onSubmit(values: ResetPasswordInput) {
    startTransition(async () => {
      const result = await resetUserPassword(values)
      if (result.success) {
        toast.success(`Password reset for ${userName}`)
        setOpen(false)
        form.reset()
      } else {
        toast.error(result.error)
      }
    })
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Reset password"
      description={`Set a new password for ${userName}. Share it with them privately.`}
      trigger={
        <Button variant="outline">
          <KeyRoundIcon />
          Reset password
        </Button>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Controller
            control={form.control}
            name="password"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="new-password">New password</FieldLabel>
                <PasswordInput
                  {...field}
                  id="new-password"
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="confirmPassword"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="confirm-password">Confirm password</FieldLabel>
                <PasswordInput
                  {...field}
                  id="confirm-password"
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-end">
            Reset password
          </SubmitButton>
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  )
}
