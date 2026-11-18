"use client"

import { useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { updateUserDetails } from "@/actions/admin"
import { SubmitButton } from "@/components/shared/submit-button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { type UpdateUserDetailsInput, updateUserDetailsSchema } from "@/schemas/user"

export function UserDetailsForm({ user }: { user: { id: string; name: string; email: string } }) {
  const [pending, startTransition] = useTransition()
  const form = useForm<UpdateUserDetailsInput>({
    resolver: zodResolver(updateUserDetailsSchema),
    defaultValues: user,
  })

  function onSubmit(values: UpdateUserDetailsInput) {
    startTransition(async () => {
      const result = await updateUserDetails(values)
      if (result.success) {
        toast.success("Details saved")
        form.reset(values)
      } else {
        toast.error(result.error)
      }
    })
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="name">Full name</FieldLabel>
              <Input {...field} id="name" aria-invalid={fieldState.invalid} />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input {...field} id="email" type="email" aria-invalid={fieldState.invalid} />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <div>
          <SubmitButton pending={pending} disabled={!form.formState.isDirty}>
            Save details
          </SubmitButton>
        </div>
      </FieldGroup>
    </form>
  )
}
